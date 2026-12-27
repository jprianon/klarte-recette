import { Suspense } from "react";

import { RecipesApp } from "@/features/recipes/components/recipes-app";

export default function RecettesPage() {
  return (
    <Suspense>
      <RecipesApp />
    </Suspense>
  );
}
