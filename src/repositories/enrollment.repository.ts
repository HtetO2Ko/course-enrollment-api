import { Prisma } from "../../prisma/generated/prisma/client";
import type { TCreateEnrollment } from "../types/enrollment";
import type { UserJwtPayload } from "../types/auth";
import { prisma } from "../utils/prisma";
import { paginate } from "../utils/paginate";

export class EnrollmentRepo {
  public async create(
    enrollmentData: TCreateEnrollment,
    reqUser: UserJwtPayload,
  ) {
    const { batchid, isWaiting } = enrollmentData;
    const enrolledBy = reqUser.userid;

    return await prisma.$transaction(
      async (tx) => {
        const batch = await tx.batch.findUnique({
          where: { batchid },
          select: {
            batchid: true,
            capacity: true,
          },
        });

        if (!batch) {
          throw new Error("BATCH_NOT_FOUND");
        }

        const existingEnrollment = await tx.enrollment.findUnique({
          where: {
            batchid_enrolledBy: {
              batchid,
              enrolledBy,
            },
          },
        });

        if (existingEnrollment) {
          throw new Error("ALREADY_ENROLLED");
        }

        const enrollmentCount = await tx.enrollment.count({
          where: { batchid },
        });

        // Never allow a normal enrollment when the batch is full.
        const actualWaitingStatus =
          isWaiting || enrollmentCount >= batch.capacity;

        return await tx.enrollment.create({
          data: {
            batchid,
            enrolledBy,
            isWaiting: actualWaitingStatus,
          },
        });
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );
  }

  public async getMyEnrollments(reqUser: UserJwtPayload) {
    return await prisma.enrollment.findMany({
      where: {
        enrolledBy: reqUser.userid,
      },
      include: {
        batch: {
          include: {
            course: {
              select: {
                courseid: true,
                title: true,
                imageURL: true,
                level: true,
                fees: true,
                duration: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  async removeMine(enrollmentid: string, userid: string) {
    const enrollment = await prisma.enrollment.findFirst({
      where: {
        enrollmentid,
        enrolledBy: userid,
      },
    });

    if (!enrollment) {
      return null;
    }

    return prisma.enrollment.delete({
      where: {
        enrollmentid,
      },
    });
  }

  public async getUnapprovedEnrollments(page: number, perPage: number) {
    return await paginate(
      prisma.enrollment,
      {
        where: {
          approved: false,
        },
      },
      {
        page,
        perPage,
      },
      {
        batch: {
          include: {
            course: {
              select: {
                courseid: true,
                title: true,
                imageURL: true,
                level: true,
                fees: true,
                duration: true,
              },
            },
          },
        },
      },
      {
        createdAt: "desc",
      },
    );
  }

  public async approveEnrollment(enrollmentid: string) {
    const result = await prisma.enrollment.updateMany({
      where: {
        enrollmentid,
        approved: false,
      },
      data: {
        approved: true,
      },
    });

    if (result.count === 0) {
      const existingEnrollment = await prisma.enrollment.findUnique({
        where: {
          enrollmentid,
        },
        select: {
          enrollmentid: true,
          approved: true,
        },
      });

      if (!existingEnrollment) {
        return {
          status: "NOT_FOUND" as const,
          data: null,
        };
      }

      return {
        status: "ALREADY_APPROVED" as const,
        data: existingEnrollment,
      };
    }

    const enrollment = await prisma.enrollment.findUnique({
      where: {
        enrollmentid,
      },
      include: {
        user: true,
        batch: {
          include: {
            course: {
              select: {
                courseid: true,
                title: true,
                imageURL: true,
                level: true,
                fees: true,
                duration: true,
              },
            },
          },
        },
      },
    });

    return {
      status: "APPROVED" as const,
      data: enrollment,
    };
  }
}
