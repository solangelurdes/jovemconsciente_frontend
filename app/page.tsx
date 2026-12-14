import { redirect } from "next/navigation";

// A landing page foi removida: a entrada na plataforma é o login.
export default function Home() {
  redirect("/login");
}
