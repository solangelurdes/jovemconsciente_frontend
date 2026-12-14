import { Suspense } from "react";
import { Loading } from "@/components_ui/basics";
import Messages from "@/components_ui/messages";

export default function MessagesPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Messages subtitle="Comunicação com os seus pacientes" />
    </Suspense>
  );
}
