import { Suspense } from "react";

import { AuthForm } from "@/components/AuthForm";
import { SiteHeader } from "@/components/SiteHeader";

export default function SignInPage() {
  return (
    <>
      <SiteHeader />
      <div className="page-scroll">
        <div className="auth-wrap">
          <Suspense fallback={null}>
            <AuthForm mode="signin" />
          </Suspense>
        </div>
      </div>
    </>
  );
}
