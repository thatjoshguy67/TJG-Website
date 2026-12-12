"use client";

import EmptyState from "./components/ui/EmptyState";
import { Button, LinkButton } from "./components/ui/Button";
import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Unhandled error:", error);
  }, [error]);

  return (
    <div className="page">
      <EmptyState heading="h1" label="Something went wrong"
        description="Try refreshing the page or head back home."
        action={<>
          <Button onClick={reset}>Try again</Button>
          <LinkButton href="/" emphasis="medium">Go home</LinkButton>
        </>}
      />
    </div>
  );
}
