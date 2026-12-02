import React from "react";
import { useLoading } from "../../../contexts/LoadingContext";
import { Button } from "../button";
import { ButtonTypes, ButtonVariants } from "../../constants";

export interface IFormActionRowProps {
  submitLabel: string;
  cancelLabel: string;
  onCancel: () => void;
  previousLabel?: string;
  onPrevious?: () => void;
  nextLabel?: string;
  onNext?: () => void;
}

export type FormActionRowProps = IFormActionRowProps;

export const FormActionRow: React.FC<FormActionRowProps> = ({
  submitLabel,
  cancelLabel,
  onCancel,
  previousLabel,
  onPrevious,
  nextLabel,
  onNext,
}) => {
  const { isLoading, isOverlayLoading } = useLoading();
  const isSubmitting = isLoading && !isOverlayLoading;

  return (
    <div className="mt-6 flex flex-col-reverse gap-3 border-t border-base-300 pt-4 sm:flex-row sm:items-center sm:justify-between">
      <Button
        type={ButtonTypes.BUTTON}
        variant={ButtonVariants.FLAT}
        onClick={onCancel}
        disabled={isSubmitting}
      >
        {cancelLabel}
      </Button>
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center">
        {onPrevious && previousLabel && (
          <Button
            type={ButtonTypes.BUTTON}
            variant={ButtonVariants.FLAT}
            onClick={onPrevious}
            disabled={isSubmitting}
          >
            {previousLabel}
          </Button>
        )}
        {onNext && nextLabel && (
          <Button
            type={ButtonTypes.BUTTON}
            variant={ButtonVariants.SECONDARY}
            onClick={onNext}
            disabled={isSubmitting}
          >
            {nextLabel}
          </Button>
        )}
        <Button
          type={ButtonTypes.SUBMIT}
          variant={ButtonVariants.PRIMARY}
          isLoading={isSubmitting}
        >
          {submitLabel}
        </Button>
      </div>
    </div>
  );
};
