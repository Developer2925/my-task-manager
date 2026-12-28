"use client";
import { Button } from "@/components/ui/Button";
import { applyUpdate, checkUpdate, useUpdate } from "@/lib/client/update";
import { BUILD_ID, shortId } from "@/lib/version";
import { Card } from "./Card";

const Mono = ({ children }: { children: React.ReactNode }) => <span className="font-mono text-xs leading-4 text-text-2 tabular-nums">{children}</span>;
const Chip = ({ children }: { children: React.ReactNode }) => <span className="rounded-full bg-accent-tint px-2 py-0.5 text-xs leading-4 font-medium text-accent-text">{children}</span>;

/** Permanent home of the update prompt, so closing the banner never hides it. Designed in Figma: "Update card". */
export function UpdateCard() {
  const u = useUpdate();
  const dev = BUILD_ID === "dev";
  const here = shortId(BUILD_ID);
  const busy = u.phase === "updating";
  return (
    <Card title="App updates" hint="Install new versions of the app from here." action={u.phase === "available" ? <Chip>Update available</Chip> : undefined}>
      <div role="status" aria-live="polite" className="flex flex-col gap-1">
        <p className="text-sm leading-[21px] font-medium">
          {dev ? "Development build" : u.phase === "available" ? "A new version is ready" : busy ? "Installing the update" : u.phase === "updated" ? `Updated to ${here}` : "You are on the latest version"}
        </p>
        <p className="text-xs leading-4 text-text-2">
          {dev ? "Updates are checked on the deployed app." : u.phase === "available" ? <Mono>{here} → {u.liveId ? shortId(u.liveId) : "new"}</Mono> : busy ? "The app reloads when it is done." : u.phase === "updated" && u.prevId ? <>Was <Mono>{shortId(u.prevId)}</Mono></> : <>Version <Mono>{here}</Mono></>}
        </p>
      </div>
      {busy && <div aria-hidden className="h-1 overflow-hidden rounded-full bg-hover"><div className="indeterminate h-full w-2/5 rounded-full bg-ink" /></div>}
      {!dev && (
        <div className="flex flex-wrap gap-2">
          {u.phase === "available" || busy ? (
            <>
              <Button variant="primary" disabled={busy} onClick={() => void applyUpdate()}>{busy ? "Updating…" : "Update now"}</Button>
              {!busy && <Button disabled={u.checking} onClick={() => void checkUpdate()}>{u.checking ? "Checking…" : "Check again"}</Button>}
            </>
          ) : (
            <Button disabled={u.checking} onClick={() => void checkUpdate()}>{u.checking ? "Checking…" : "Check for updates"}</Button>
          )}
        </div>
      )}
    </Card>
  );
}
