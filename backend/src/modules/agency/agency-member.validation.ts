import { z } from "zod";

export const getAgencyMembersSchema = z.object({
  params: z.object({
    agencyId: z.uuid("Invalid agency ID"),
  }).strict(),

  body: z.object({}).strict(),

  query: z.object({}).strict(),
}).strict();

export const updateAgencyMemberRoleSchema = z
  .object({
    params: z
      .object({
        agencyId: z.uuid("Invalid agency ID"),
        memberId: z.uuid("Invalid member ID"),
      })
      .strict(),

    body: z
      .object({
        role: z.enum(["ADMIN", "AGENT"]),
      })
      .strict(),

    query: z.object({}).strict(),
  })
  .strict();

  export const updateAgencyMemberStatusSchema = z
  .object({
    params: z
      .object({
        agencyId: z.uuid("Invalid agency ID"),
        memberId: z.uuid("Invalid member ID"),
      })
      .strict(),

    body: z
      .object({
        status: z.enum(["ACTIVE", "SUSPENDED"]),
      })
      .strict(),

    query: z.object({}).strict(),
  })
  .strict();

  export const removeAgencyMemberSchema = z
  .object({
    params: z
      .object({
        agencyId: z.uuid("Invalid agency ID"),
        memberId: z.uuid("Invalid member ID"),
      })
      .strict(),

    body: z.object({}).strict(),
    query: z.object({}).strict(),
  })
  .strict();

  export const leaveAgencySchema = z
  .object({
    params: z
      .object({
        agencyId: z.uuid("Invalid agency ID"),
      })
      .strict(),

    body: z.object({}).strict(),
    query: z.object({}).strict(),
  })
  .strict();

  export const transferAgencyOwnershipSchema = z
  .object({
    params: z
      .object({
        agencyId: z.uuid("Invalid agency ID"),
      })
      .strict(),

    body: z
      .object({
        newOwnerId: z.uuid("Invalid new owner ID"),
      })
      .strict(),

    query: z.object({}).strict(),
  })
  .strict();