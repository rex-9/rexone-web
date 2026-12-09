import React, { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import AppRoutes from "../../../AppRoutes";
import { DialogAuthSteps } from "..";

export const SignInPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const email = searchParams.get("email")?.trim();
    navigate(
      AppRoutes.buildDialogUrl(
        DialogAuthSteps.INITIAL,
        email ? { email } : undefined,
      ),
      {
        replace: true,
      },
    );
  }, [navigate, searchParams]);

  return <div />;
};

export default SignInPage;
