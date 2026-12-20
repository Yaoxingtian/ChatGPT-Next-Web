import { Analytics } from "@vercel/analytics/react";
import { Home } from "../components/home";
import { getServerSideConfig } from "../config/server";

export default function ChatPage() {
  return (
    <>
      <Home />
      {getServerSideConfig().isVercel && <Analytics />}
    </>
  );
}
