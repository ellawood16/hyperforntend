import { GuideCoachMark } from "./GuideCoachMark";
import { useNewUserGuide } from "./useNewUserGuide";

export function NewUserGuide() {
  const guide = useNewUserGuide();
  if (!guide.visible) return null;
  return <GuideCoachMark guide={guide} />;
}
