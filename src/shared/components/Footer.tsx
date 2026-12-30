import { FOOTER_LINKS } from "@/shared/config";

export function Footer() {
  return (
    <footer className="mt-auto pt-10 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center text-xs leading-relaxed text-muted">
      <p>재미로 보는 테스트입니다. 심리 진단이나 전문 상담이 아닙니다.</p>
      {FOOTER_LINKS.length > 0 && (
        <ul className="mt-2 flex justify-center gap-4">
          {FOOTER_LINKS.map((link) => (
            <li key={link.href}>
              <a href={link.href} target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-ink">
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      )}
    </footer>
  );
}
