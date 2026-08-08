import type { CatArchetype } from "../../services/catProfile";
import { LazyCatPreview3D } from "../space/LazyCatPreview3D";

export function OnboardingCatPreview({ archetype }: { archetype: CatArchetype }) {
  return <LazyCatPreview3D archetype={archetype} />;
}
