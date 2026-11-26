import type { Prisma } from "../../prisma/generated/prisma/client";
import type { UserJwtPayload } from "../types/auth";
import type { TCreateCourse, TUpdateCourse } from "../types/course";
import { paginate } from "../utils/paginate";
import { prisma } from "../utils/prisma";

export class CourseRepo {
  public async create(courseData: TCreateCourse, reqUser: UserJwtPayload) {
    const createdBy = reqUser.userid;

    const result = await prisma.course.create({
      data: {
        ...courseData,
        createdBy,
      },
    });
    return result;
  }

  public async getAll(search?: string, page: number = 1, perPage: number = 10) {
    const where: Prisma.CourseWhereInput = search
      ? {
          OR: [
            {
              title: {
                contains: search,
                mode: "insensitive",
              },
            },
            {
              description: {
                contains: search,
                mode: "insensitive",
              },
            },
          ],
        }
      : {};

    return await paginate(prisma.course, { where }, { page, perPage });
  }

  public async update(data: TUpdateCourse, courseid: string) {
    return await prisma.course.update({
      where: {
        courseid,
      },
      data,
    });
  }

  public async delete(courseid: string) {
    return await prisma.course.delete({
      where: {
        courseid,
      },
    });
  }
}
