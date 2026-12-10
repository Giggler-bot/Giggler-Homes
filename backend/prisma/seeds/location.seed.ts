
import { prisma } from "../../src/lib/prisma";
import { LocationLevel } from "../../src/generated/prisma/client";

import { generateStableSlug } from "../../src/common/utils/slug";
import { locations } from "./data/location.data";

export async function seedLocation() {
  await prisma.$transaction(async (tx) => {
    for (const locationData of locations) {
      const { region, districts, areas } = locationData;

      // Validate duplicate district names.
      const districtNames = districts.map((item) => item.name);

      if (new Set(districtNames).size !== districtNames.length) {
        throw new Error(`Duplicate district found in ${region}`);
      }

      // 1. Find or create the region.
      let regionRecord = await tx.location.findFirst({
        where: {
          region,
          level: LocationLevel.REGION,
          parentId: null,
        },
      });

      if (!regionRecord) {
        const regionSlug = generateStableSlug(region);

        regionRecord = await tx.location.create({
          data: {
            region,
            level: LocationLevel.REGION,
            district: null,
            area: null,
            parentId: null,
            slug: regionSlug,
          },
        });
      } else {
        // Normalize the existing region record.
        regionRecord = await tx.location.update({
          where: { id: regionRecord.id },
          data: {
            level: LocationLevel.REGION,
            district: null,
            area: null,
            parentId: null,
          },
        });
      }

      // 2. Create or update districts.
      for (const districtData of districts) {
        const districtSlug = generateStableSlug(
          `${regionRecord.slug}-${districtData.name}`,
        );

        const districtRecord = await tx.location.upsert({
          where: { slug: districtSlug },

          update: {
            region,
            level: LocationLevel.DISTRICT,
            district: districtData.name,
            area: null,
            parentId: regionRecord.id,
          },

          create: {
            region,
            level: LocationLevel.DISTRICT,
            district: districtData.name,
            area: null,
            parentId: regionRecord.id,
            slug: districtSlug,
          },
        });

        // 3. Create or update areas under districts.
        for (const areaName of districtData.areas) {
          const areaSlug = generateStableSlug(
            `${districtSlug}-${areaName}`,
          );

          await tx.location.upsert({
            where: { slug: areaSlug },

            update: {
              region,
              level: LocationLevel.AREA,
              district: districtData.name,
              area: areaName,
              parentId: districtRecord.id,
            },

            create: {
              region,
              level: LocationLevel.AREA,
              district: districtData.name,
              area: areaName,
              parentId: districtRecord.id,
              slug: areaSlug,
            },
          });
        }
      }

      // 4. Create or update areas directly under regions.
      for (const areaName of areas) {
        const areaSlug = generateStableSlug(
          `${regionRecord.slug}-${areaName}`,
        );

        await tx.location.upsert({
          where: { slug: areaSlug },

          update: {
            region,
            level: LocationLevel.AREA,
            district: null,
            area: areaName,
            parentId: regionRecord.id,
          },

          create: {
            region,
            level: LocationLevel.AREA,
            district: null,
            area: areaName,
            parentId: regionRecord.id,
            slug: areaSlug,
          },
        });
      }
    }
  }, {
    maxWait: 100000,
    timeout: 300000,
  });

  console.log("✅ Locations seeded successfully");
}
