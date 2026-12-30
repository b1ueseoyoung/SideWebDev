import Link from "next/link";
import { buttonClass, Screen, TopBar } from "@/features/mirror/components/ui";

export default function NotFound() {
  return (
    <Screen>
      <TopBar />
      <main className="flex flex-1 flex-col justify-center pb-24">
        <h1 className="text-[25px] leading-[1.35] font-extrabold tracking-[-0.035em]">이 거울은 찾을 수 없어요.</h1>
        <p className="mt-2 mb-7 text-[15px] leading-relaxed text-muted">주소가 잘렸거나 없는 거울이에요. 대신 내 거울은 바로 만들 수 있어요.</p>
        <Link href="/" className={buttonClass("primary")}>
          내 거울치료 만들기
        </Link>
      </main>
    </Screen>
  );
}
