import "dotenv/config";

const API_URL =
  process.env.API_URL ?? "http://localhost:5000/api/v1/auth/refresh";

const refreshToken = process.env.REFRESH_TOKEN;

if (!refreshToken) {
  console.error("Missing REFRESH_TOKEN environment variable.");
  process.exit(1);
}

async function refreshRequest(requestNumber) {
  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Client-Type": "MOBILE",
      },
      body: JSON.stringify({ refreshToken }),
    });

    const data = await response.json();

    return {
      requestNumber,
      status: response.status,
      success: data.success,
      message: data.message,
      accessToken: data.data?.accessToken,
    };
  } catch (error) {
    return {
      requestNumber,
      status: 0,
      success: false,
      message: error.message,
    };
  }
}

async function main() {
  console.log("Sending two concurrent refresh requests...\n");

  const results = await Promise.all([
    refreshRequest(1),
    refreshRequest(2),
  ]);

  for (const result of results) {
    console.log(`Request ${result.requestNumber}`);
    console.log(`HTTP Status: ${result.status}`);
    console.log(`Success: ${result.success}`);
    console.log(`Message: ${result.message}\n`);
  }

  const successfulRequest = results.find(
    (result) => result.success && result.accessToken,
  );

  if (successfulRequest) {
    console.log("Checking whether the session remains active...");

    const meUrl = API_URL.replace(/\/refresh\/?$/, "/me");

    const meResponse = await fetch(meUrl, {
      headers: {
        Authorization: `Bearer ${successfulRequest.accessToken}`,
      },
    });

    console.log(`GET /me status: ${meResponse.status}`);
    console.log(
      `Expected after reuse detection: 401 Unauthorized`,
    );
  }

  const successCount = results.filter((r) => r.success).length;
  const reuseDetected = results.some((r) =>
    r.message?.toLowerCase().includes("reuse detected"),
  );

  console.log("\n--- Test Summary ---");

  if (successCount === 1 && reuseDetected) {
    console.log("Both requests did not independently rotate the token.");
    console.log("Refresh-token reuse detection was triggered.");
  } else if (successCount === 2) {
    console.log("WARNING: Both requests succeeded. Investigate concurrency.");
  } else {
    console.log("Review the responses to determine the outcome.");
  }
}

main();