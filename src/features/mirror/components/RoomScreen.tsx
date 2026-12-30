"use client";

import { MotionConfig } from "framer-motion";
import { Loader2 } from "lucide-react";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { errorMessage, fetchRoom } from "../client";
import { readOwnerToken, readReveal, saveOwnerToken, saveReveal, subscribeStored } from "../ownerToken";
import type { Reveal, RoomView, SubmitResponseResult } from "../types";
import { ReportDashboard } from "./ReportDashboard";
import { Button, Notice, Screen } from "./ui";
import { VotedScreen } from "./VotedScreen";
import { VoteFlow } from "./VoteFlow";

/**
 * 공용 방. initialView 는 서버가 "방문자" 기준으로 만든 것이라 비밀이 없다.
 * 이 브라우저에 주인 토큰이 있거나 ?key= 로 들어왔으면 주인 화면을 다시 받아 온다.
 */
export function RoomScreen({ code, shareUrl, initialView }: { code: string; shareUrl: string; initialView: RoomView | null }) {
  const token = useSyncExternalStore(
    subscribeStored,
    () => readOwnerToken(code),
    () => null,
  );
  // 서버는 이 브라우저에 저장된 답을 모른다. 첫 그림은 서버와 똑같이 "없음" 으로 맞추고, 연결된 뒤에 읽는다.
  const storedReveal = useSyncExternalStore(
    subscribeStored,
    () => readReveal(code),
    () => null,
  );
  const [view, setView] = useState<RoomView | null>(initialView);
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justVoted, setJustVoted] = useState<Reveal | null>(null);

  const load = useCallback(
    () =>
      fetchRoom(code, readOwnerToken(code))
        .then(
          (next) => {
            setView(next);
            setError(null);
          },
          (e: unknown) => setError(errorMessage(e)),
        )
        .finally(() => setChecked(true)),
    [code],
  );

  useEffect(() => {
    const incoming = new URLSearchParams(window.location.search).get("key");
    if (!incoming) {
      if (readOwnerToken(code) || !initialView) void load();
      return;
    }
    // 관리 링크: 저장하고 주소창에서 바로 지운다. 틀린 키였으면 원래 저장돼 있던 값으로 되돌린다.
    const previous = readOwnerToken(code);
    window.history.replaceState(null, "", window.location.pathname);
    saveOwnerToken(code, incoming);
    void fetchRoom(code, incoming)
      .then((next) => {
        if (!next.isOwner) saveOwnerToken(code, previous === incoming ? null : previous);
      })
      .catch(() => {}) // 연결 문제면 키를 남겨 두고, 아래 load 가 오류를 보여 준다
      .then(load);
  }, [code, initialView, load]);

  const onVoted = useCallback(
    (result: SubmitResponseResult) => {
      saveReveal(code, result.reveal);
      setJustVoted(result.reveal);
      setView((v) => v && { ...v, hasVoted: true, responseCount: result.responseCount });
      window.scrollTo(0, 0);
      void load();
    },
    [code, load],
  );

  const leaveOwner = useCallback(() => {
    saveOwnerToken(code, null);
    setView(null);
    setChecked(false);
    void fetchRoom(code, null)
      .then(
        (next) => {
          setView(next);
          setError(null);
        },
        (e: unknown) => setError(errorMessage(e)),
      )
      .finally(() => setChecked(true));
  }, [code]);

  const ownerPending = token !== null && !view?.isOwner && !checked;

  let body;
  if (view && !ownerPending) {
    if (view.isOwner && token) body = <ReportDashboard view={view} ownerToken={token} shareUrl={shareUrl} onRefresh={load} onLeaveOwner={leaveOwner} />;
    else if (view.hasVoted) body = <VotedScreen view={view} reveal={justVoted ?? storedReveal} fresh={justVoted !== null} shareUrl={shareUrl} />;
    else body = <VoteFlow view={view} onVoted={onVoted} onAlreadyVoted={load} />;
  } else if (error) {
    body = (
      <main className="flex flex-1 flex-col items-center justify-center">
        <Notice>{error}</Notice>
        <Button onClick={load}>다시 시도</Button>
      </main>
    );
  } else {
    body = (
      <main className="grid flex-1 place-items-center">
        <Loader2 className="size-7 animate-spin text-muted" aria-label="불러오는 중" />
      </main>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <Screen>{body}</Screen>
    </MotionConfig>
  );
}
