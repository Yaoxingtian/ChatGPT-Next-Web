import ChatPage from "./chat/page";
import Dashboard from "./markets/dashboard";

const desktop = !!process.env.BUILD_APP;
export const metadata = desktop
  ? {}
  : {
      title: "观澜 · 全球市场与投资晨报",
      manifest: "/guanlan.webmanifest",
      appleWebApp: { title: "观澜" },
      description:
        "查看全球指数、商品、利率与美股日线，跟踪财经快讯、机构观点与宏观日历。",
      icons: { icon: "/guanlan.svg" },
    };

export default function App() {
  return desktop ? <ChatPage /> : <Dashboard />;
}
