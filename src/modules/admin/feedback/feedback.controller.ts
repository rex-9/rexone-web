// src/modules/admin/feedback/feedback.controller.ts
import { parsePagyList, parseRecord, getApiError } from "../../../services/api.service";
import type { IApiPagination } from "../../../models";
import type {
  IAdminFeedback,
  IAdminFeedbackConfig,
  IAdminFeedbackFilters,
  IUpdateFeedbackPayload,
} from "./types";
import { Admin } from "..";

class FeedbackController {
  async getFeedbacks(params?: IAdminFeedbackFilters): Promise<{
    success: boolean;
    feedbacks: IAdminFeedback[];
    pagination: IApiPagination | null;
    config?: IAdminFeedbackConfig;
    error?: string;
  }> {
    const response = await Admin.FeedbackService.getFeedbacks(params);
    const { status, meta } = response.data || {};

    if (status?.success) {
      const { records, pagination } = parsePagyList<IAdminFeedback>(response);
      const rawMeta = meta as { config?: IAdminFeedbackConfig } | undefined;
      return {
        success: true,
        feedbacks: records,
        pagination,
        config: rawMeta?.config,
      };
    }

    return {
      success: false,
      feedbacks: [],
      pagination: null,
      error: getApiError(response, "Failed to load feedback"),
    };
  }

  async getFeedback(id: string): Promise<{
    success: boolean;
    feedback?: IAdminFeedback;
    config?: IAdminFeedbackConfig;
    error?: string;
  }> {
    const response = await Admin.FeedbackService.getFeedback(id);
    const { status, data: body, meta } = response.data || {};

    if (status?.success && body) {
      const rawMeta = meta as { config?: IAdminFeedbackConfig } | undefined;
      return {
        success: true,
        feedback: parseRecord<IAdminFeedback>(body),
        config: rawMeta?.config,
      };
    }

    return {
      success: false,
      error: getApiError(response, "Failed to load feedback details"),
    };
  }

  async updateFeedback(
    id: string,
    data: IUpdateFeedbackPayload,
  ): Promise<{
    success: boolean;
    feedback?: IAdminFeedback;
    error?: string;
  }> {
    const response = await Admin.FeedbackService.updateFeedback(id, data);
    const { status, data: body } = response.data || {};

    if (status?.success && body) {
      return { success: true, feedback: parseRecord<IAdminFeedback>(body) };
    }

    return {
      success: false,
      error: getApiError(response, "Failed to update feedback"),
    };
  }
}

export default new FeedbackController();
