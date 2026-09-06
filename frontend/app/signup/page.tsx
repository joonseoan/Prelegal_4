import { Suspense } from "react";

import { AuthForm } from "@/components/AuthForm";
import { SiteHeader } from "@/components/SiteHeader";

export default function SignUpPage() {
  return (
    <>
      <SiteHeader />
      <div className="page-scroll">
        <div className="auth-wrap">
          <Suspense fallback={null}>
            <AuthForm mode="signup" />
          </Suspense>
        </div>
      </div>
    </>
  );
}
