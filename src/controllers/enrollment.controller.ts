import type { Request, Response } from "express";
import { sendResponse } from "../utils/response.util";
import { StatusCode } from "../types/response";
import { getErrorMessage } from "../utils/error";
import type { EnrollmentService } from "../services/enrollment.service";
import type { TCreateEnrollment } from "../types/enrollment";

export class EnrollmentController {
  constructor(private enrollmentService: EnrollmentService) {}

  create = async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        return sendResponse(res, {
          statusCode: StatusCode.BAD_REQUEST,
          success: false,
          message: "Unauthorized!",
        });
      }

      const { batchid, isWaiting } = req.body;

      if (
        !batchid ||
        typeof batchid !== "string" ||
        typeof isWaiting !== "boolean"
      ) {
        return sendResponse(res, {
          statusCode: StatusCode.BAD_REQUEST,
          success: false,
          message: "Batch ID and isWaiting are required.",
        });
      }

      const data: TCreateEnrollment = {
        batchid: batchid.trim(),
        isWaiting,
      };

      const result = await this.enrollmentService.create(data, req.user);

      return sendResponse(res, {
        statusCode: StatusCode.CREATED,
        message: result.isWaiting
          ? "Batch is full. You have been added to the waiting list."
          : "Enrollment created successfully.",
        data: result,
      });
    } catch (error: unknown) {
      const errorMessage = getErrorMessage(error);

      if (errorMessage === "BATCH_NOT_FOUND") {
        return sendResponse(res, {
          statusCode: StatusCode.BAD_REQUEST,
          success: false,
          message: "Batch not found.",
        });
      }

      if (errorMessage === "ALREADY_ENROLLED") {
        return sendResponse(res, {
          statusCode: StatusCode.BAD_REQUEST,
          success: false,
          message: "You have already enrolled in this batch.",
        });
      }

      // Prisma transaction serialization conflict
      if (error instanceof Error && "code" in error && error.code === "P2034") {
        return sendResponse(res, {
          statusCode: StatusCode.BAD_REQUEST,
          success: false,
          message: "Enrollment conflict. Please try again.",
        });
      }

      return sendResponse(res, {
        statusCode: StatusCode.INTERNAL_SERVER_ERROR,
        success: false,
        message: "Internal Server Error during enrollment creation.",
        error: process.env.NODE_ENV === "production" ? null : errorMessage,
      });
    }
  };

  getMyEnrollments = async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        return sendResponse(res, {
          statusCode: StatusCode.BAD_REQUEST,
          success: false,
          message: "Unauthorized!",
        });
      }

      const result = await this.enrollmentService.getMyEnrollments(req.user);

      return sendResponse(res, {
        data: result,
      });
    } catch (error: unknown) {
      return sendResponse(res, {
        statusCode: StatusCode.INTERNAL_SERVER_ERROR,
        success: false,
        message: "Internal Server Error during enrollment retrieval.",
        error:
          process.env.NODE_ENV === "production" ? null : getErrorMessage(error),
      });
    }
  };

  removeMine = async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        return sendResponse(res, {
          statusCode: StatusCode.BAD_REQUEST,
          success: false,
          message: "Unauthorized.",
        });
      }

      const enrollmentid =
        typeof req.params.enrollmentid === "string"
          ? req.params.enrollmentid.trim()
          : "";

      if (!enrollmentid) {
        return sendResponse(res, {
          statusCode: StatusCode.BAD_REQUEST,
          success: false,
          message: "Missing enrollment ID.",
        });
      }

      const result = await this.enrollmentService.removeMine(
        enrollmentid,
        req.user.userid,
      );

      if (!result) {
        return sendResponse(res, {
          statusCode: StatusCode.BAD_REQUEST,
          success: false,
          message: "Enrollment not found.",
        });
      }

      return sendResponse(res, {
        data: result,
        message: "Enrollment cancelled successfully.",
      });
    } catch (error: unknown) {
      return sendResponse(res, {
        statusCode: StatusCode.INTERNAL_SERVER_ERROR,
        success: false,
        message: "Failed to cancel enrollment.",
        error:
          process.env.NODE_ENV === "production" ? null : getErrorMessage(error),
      });
    }
  };

  getUnapprovedEnrollments = async (req: Request, res: Response) => {
    try {
      const page = Number(req.query.page ?? 1);
      const perPage = Number(req.query.perPage ?? 10);

      if (
        !Number.isInteger(page) ||
        !Number.isInteger(perPage) ||
        page < 1 ||
        perPage < 1 ||
        perPage > 100
      ) {
        return sendResponse(res, {
          statusCode: StatusCode.BAD_REQUEST,
          success: false,
          message: "Invalid pagination parameters.",
        });
      }

      const result = await this.enrollmentService.getUnapprovedEnrollments(
        page,
        perPage,
      );

      return sendResponse(res, {
        data: result,
      });
    } catch (error: unknown) {
      return sendResponse(res, {
        statusCode: StatusCode.INTERNAL_SERVER_ERROR,
        success: false,
        message: "Internal Server Error during enrollment retrieval.",
        error:
          process.env.NODE_ENV === "production" ? null : getErrorMessage(error),
      });
    }
  };

  approveEnrollment = async (req: Request, res: Response) => {
    try {
      const enrollmentid =
        typeof req.params.enrollmentid === "string"
          ? req.params.enrollmentid.trim()
          : undefined;

      if (!enrollmentid) {
        return sendResponse(res, {
          statusCode: StatusCode.BAD_REQUEST,
          success: false,
          message: "Enrollment ID is required.",
        });
      }

      const result =
        await this.enrollmentService.approveEnrollment(enrollmentid);

      if (result.status === "NOT_FOUND") {
        return sendResponse(res, {
          statusCode: StatusCode.NOT_FOUND,
          success: false,
          message: "Enrollment not found.",
        });
      }

      if (result.status === "ALREADY_APPROVED") {
        return sendResponse(res, {
          statusCode: StatusCode.CONFLICT,
          success: false,
          message: "This enrollment has already been approved.",
          data: result.data,
        });
      }

      return sendResponse(res, {
        data: result.data,
      });
    } catch (error: unknown) {
      return sendResponse(res, {
        statusCode: StatusCode.INTERNAL_SERVER_ERROR,
        success: false,
        message: "Internal Server Error during enrollment approval.",
        error:
          process.env.NODE_ENV === "production" ? null : getErrorMessage(error),
      });
    }
  };
}
