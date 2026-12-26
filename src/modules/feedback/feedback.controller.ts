// src/modules/feedback/feedback.controller.ts

import FeedbackService from "./feedback.service";
import {
  ICreateFeedbackRequest,
  IFeedback,
  IFeedbackListParams,
  IFeedbackMetadata,
} from "./types";
import { parsePagyList } from "../../services/api.service";
import { BROWSER_NAMES, OS_NAMES } from "../log/constants";
import LogController from "../log/log.controller";

export class FeedbackController {
  /**
   * Submits feedback with automatic device, browser, and page telemetry
   * strictly conforming to the backend Feedback::Metadata contract (Law U15).
   * Frictionless: does not navigate or reload page.
   */
  static async submitFeedback(params: {
    content: string;
    rating?: number;
    metadata?: IFeedbackMetadata;
  }): Promise<IFeedback> {
    const telemetry = LogController.getBrowserTelemetry();

    const feedback: ICreateFeedbackRequest = {
      content: params.content.trim(),
      rating: params.rating,
      page: telemetry.page,
      browser: telemetry.browser?.name ?? BROWSER_NAMES.UNKNOWN,
      os: telemetry.os?.name ?? OS_NAMES.UNKNOWN,
      device: telemetry.screenResolution,
      metadata: {
        ...params.metadata,
        locale: params.metadata?.locale || telemetry.locale,
        ...(telemetry.userAgent ? { user_agent: telemetry.userAgent } : {}),
        ...(telemetry.viewport ? { viewport: telemetry.viewport } : {}),
      },
    };

    const response = await FeedbackService.submitFeedback(feedback);
    if (!response.data?.status?.success) {
      throw new Error(
        response.data?.status?.error ||
          response.data?.status?.message ||
          response.error ||
          "Failed to submit feedback",
      );
    }

    const item = response.data.data;
    return {
      ...item.attributes,
      id: item.id,
    };
  }

  /**
   * Admin: fetch paginated feedbacks
   */
  static async getAdminFeedbacks(params?: IFeedbackListParams) {
    const response = await FeedbackService.getAdminFeedbacks(params);
    return parsePagyList<IFeedback>(response);
  }
}

export default FeedbackController;
