import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AppLocales, t } from "../../../locales";
import {
  Dialog,
  FormContainer,
  RatingSlider,
  TextArea,
  Button,
} from "../../../design/components";
import {
  ButtonTypes,
  ButtonVariants,
  ComponentSizes,
} from "../../../design/constants";
import { useToast, useLoading } from "../../../contexts";
import { DialogParams } from "../../auth";
import FeedbackController from "../feedback.controller";
import {
  FEEDBACK_CONTENT_MAX_LENGTH,
  FEEDBACK_QUERY_PARAMS,
  FEEDBACK_RATINGS,
} from "../constants";

export interface IFeedbackDialogProps {
  isOpen?: boolean;
  onClose?: () => void;
}

const FEEDBACK_QUERY_KEYS = [
  DialogParams.DIALOG,
  FEEDBACK_QUERY_PARAMS.RATING,
  FEEDBACK_QUERY_PARAMS.CONTENT,
] as const;

function parseUrlRating(raw: string | null): number {
  if (!raw) return FEEDBACK_RATINGS.DEFAULT;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return FEEDBACK_RATINGS.DEFAULT;
  return Math.min(
    FEEDBACK_RATINGS.MAX,
    Math.max(FEEDBACK_RATINGS.MIN, Math.round(parsed)),
  );
}

export const FeedbackDialog: React.FC<IFeedbackDialogProps> = ({
  isOpen: isOpenProp,
  onClose,
}) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { success, error, warning } = useToast();
  const { isLoading, setLoading } = useLoading();

  const isUrlOpen =
    searchParams.get(DialogParams.DIALOG) === DialogParams.FEEDBACK;
  const isOpen = isOpenProp ?? isUrlOpen;

  const [content, setContent] = useState(
    () => searchParams.get(FEEDBACK_QUERY_PARAMS.CONTENT) || "",
  );
  const [rating, setRating] = useState<number>(() =>
    parseUrlRating(searchParams.get(FEEDBACK_QUERY_PARAMS.RATING)),
  );

  useEffect(() => {
    if (!isOpen) return;
    const urlContent = searchParams.get(FEEDBACK_QUERY_PARAMS.CONTENT);
    const urlRating = searchParams.get(FEEDBACK_QUERY_PARAMS.RATING);
    if (urlContent !== null) {
      setContent(urlContent);
    }
    if (urlRating !== null) {
      setRating(parseUrlRating(urlRating));
    }
  }, [isOpen, searchParams]);

  const syncUrlParams = (nextRating: number, nextContent: string) => {
    if (!isUrlOpen) return;
    const params = new URLSearchParams(searchParams);
    params.set(FEEDBACK_QUERY_PARAMS.RATING, String(nextRating));
    if (nextContent) {
      params.set(FEEDBACK_QUERY_PARAMS.CONTENT, nextContent);
    } else {
      params.delete(FEEDBACK_QUERY_PARAMS.CONTENT);
    }
    setSearchParams(params, { replace: true });
  };

  const handleRatingChange = (nextRating: number) => {
    setRating(nextRating);
    syncUrlParams(nextRating, content);
  };

  const handleContentChange = (nextContent: string) => {
    setContent(nextContent);
    syncUrlParams(rating, nextContent);
  };

  const handleClose = () => {
    if (isUrlOpen) {
      const params = new URLSearchParams(searchParams);
      FEEDBACK_QUERY_KEYS.forEach((key) => params.delete(key));
      setSearchParams(params, { replace: true });
    }
    setContent("");
    setRating(FEEDBACK_RATINGS.DEFAULT);
    onClose?.();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) {
      warning(t(AppLocales.Feedback.ErrorEmpty));
      return;
    }

    try {
      setLoading(true);
      await FeedbackController.submitFeedback({
        content,
        rating,
      });

      success(t(AppLocales.Feedback.SuccessMessage));
      handleClose();
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : t(AppLocales.Feedback.ErrorSubmit);
      error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={handleClose}
      title={t(AppLocales.Feedback.Title)}
    >
      <FormContainer
        onSubmit={handleSubmit}
        className="p-0 bg-transparent gap-4"
      >
        <RatingSlider
          value={rating}
          onChange={handleRatingChange}
          min={FEEDBACK_RATINGS.MIN}
          max={FEEDBACK_RATINGS.MAX}
          label={t(AppLocales.Feedback.RatingLabel)}
          disabled={isLoading}
        />

        <TextArea
          id="feedback-content"
          label={t(AppLocales.Feedback.ContentLabel)}
          rows={4}
          maxLength={FEEDBACK_CONTENT_MAX_LENGTH}
          showCounter
          value={content}
          onChange={(e) => handleContentChange(e.target.value)}
          placeholder={t(AppLocales.Feedback.Placeholder)}
          disabled={isLoading}
          autoExpand={false}
        />

        <div className="flex justify-end gap-2 pt-2">
          <Button
            type={ButtonTypes.BUTTON}
            variant={ButtonVariants.FLAT}
            size={ComponentSizes.SM}
            onClick={handleClose}
            disabled={isLoading}
          >
            {t(AppLocales.Common.Cancel)}
          </Button>
          <Button
            type={ButtonTypes.SUBMIT}
            variant={ButtonVariants.PRIMARY}
            size={ComponentSizes.SM}
            isLoading={isLoading}
            disabled={isLoading || !content.trim()}
          >
            {t(AppLocales.Feedback.Submit)}
          </Button>
        </div>
      </FormContainer>
    </Dialog>
  );
};

export default FeedbackDialog;
