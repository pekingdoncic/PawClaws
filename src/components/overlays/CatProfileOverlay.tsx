import { useEffect, useMemo, useState } from "react";
import { useOverlayStore } from "../../store/overlayStore";
import { usePetStore } from "../../store/petStore";
import { useOpenClawStore } from "../../store/openclawStore";
import { LazyCatPreview3D } from "../space/LazyCatPreview3D";
import {
  deriveBodyState,
  deriveLifeStage,
  deriveMood,
  getArchetypeLabel,
  getCatProfileState,
  getConnectionLabel,
  getHeroStatusLine,
  getVisibleStateTags,
  saveCatProfilePatch,
  type CatProfileState,
  type CompanionMode,
  type ConnectionStatus,
  type InteractionTolerance,
  type InterventionLevel,
  type PreferredCatTone,
  type SilencePreference,
} from "../../services/catProfile";
import {
  verifyOpenClawConnection,
  type OpenClawConfig,
} from "../../services/openclaw";

interface CatProfileOverlayProps {
  isOpen: boolean;
}

type EditorMode = "cat" | "user" | "openclaw" | null;

const DEFAULT_OPENCLAW_URL =
  import.meta.env.VITE_OPENCLAW_DEFAULT_URL || "https://pawclaw.zeabur.app";

export function CatProfileOverlay({ isOpen }: CatProfileOverlayProps) {
  const closeOverlay = useOverlayStore((s) => s.closeOverlay);
  const totalFish = usePetStore((s) => s.totalFish);
  const catStage = usePetStore((s) => s.catStage);
  const memorySync = useOpenClawStore((s) => s.memorySync);
  const memoryRecords = useOpenClawStore((s) => s.memoryRecords);

  const [profile, setProfile] = useState<CatProfileState>(() => getCatProfileState());
  const [editor, setEditor] = useState<EditorMode>(null);
  const [isTestingConnection, setIsTestingConnection] = useState(false);
  const [testReply, setTestReply] = useState("");

  useEffect(() => {
    if (isOpen) {
      setProfile(getCatProfileState());
      setEditor(null);
    }
  }, [isOpen]);

  const computedProfile = useMemo(() => {
    const lifeStage = deriveLifeStage(totalFish);
    const mood = deriveMood(totalFish, profile.openclaw.connectionStatus);
    const bodyState = deriveBodyState(mood, lifeStage);

    return {
      ...profile,
      cat: {
        ...profile.cat,
        lifeStage,
        mood,
        bodyState,
      },
    };
  }, [profile, totalFish]);

  const stateTags = useMemo(
    () => getVisibleStateTags(computedProfile),
    [computedProfile]
  );

  function commitPatch(patch: Partial<CatProfileState>) {
    const next = saveCatProfilePatch(patch);
    setProfile(next);
  }

  async function handleTestConnection() {
    const config: OpenClawConfig = {
      baseUrl: computedProfile.openclaw.baseUrl.trim(),
      apiKey: computedProfile.openclaw.apiKey.trim(),
    };

    if (!config.baseUrl || !config.apiKey) {
      const nextStatus: ConnectionStatus = "guest_mode";
      commitPatch({
        openclaw: {
          ...computedProfile.openclaw,
          connectionStatus: nextStatus,
          lastVerifiedAt: Date.now(),
          lastVerificationNote: "还没填地址或 token，暂时只能以游客模式陪伴。",
        },
      });
      setTestReply("");
      return;
    }

    setIsTestingConnection(true);
    setTestReply("");

    try {
      const response = await verifyOpenClawConnection(config);
      commitPatch({
        openclaw: {
          ...computedProfile.openclaw,
          connectionStatus: "connected",
          lastVerifiedAt: Date.now(),
          lastVerificationNote: `通信测试成功，当前通过 ${response.transport} 通道回传。`,
        },
      });
      setTestReply(response.result);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "连接测试失败。";
      const nextStatus: ConnectionStatus = /token mismatch|unauthorized/i.test(errorMessage)
        ? "auth_error"
        : "disconnected";
      commitPatch({
        openclaw: {
          ...computedProfile.openclaw,
          connectionStatus: nextStatus,
          lastVerifiedAt: Date.now(),
          lastVerificationNote: errorMessage,
        },
      });
      setTestReply("");
    } finally {
      setIsTestingConnection(false);
    }
  }

  return (
    <div
      className="absolute inset-0 z-50 transition-opacity"
      data-ui-overlay="true"
      style={{
        opacity: isOpen ? 1 : 0,
        pointerEvents: isOpen ? "auto" : "none",
        transitionDuration: "var(--duration-overlay)",
        transitionTimingFunction: "var(--ease-overlay)",
      }}
    >
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(245, 237, 224, 0.3) 0%, rgba(234, 225, 212, 0.24) 100%), var(--image-bg-main) center / cover no-repeat",
        }}
      />

      <div
        className="absolute inset-0 overflow-y-auto"
        data-ui-interactive="true"
        onPointerDown={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="sticky top-0 z-20 flex items-center justify-between px-5 pt-5 pb-4"
          style={{
            background: "rgba(245, 239, 230, 0.22)",
            backdropFilter: "blur(12px)",
          }}
        >
          <button
            type="button"
            onClick={closeOverlay}
            className="text-sm font-light"
            style={{ color: "var(--color-text-secondary)" }}
            data-ui-interactive="true"
          >
            返回
          </button>
          <p className="text-sm font-light" style={{ color: "var(--color-text-primary)" }}>
            猫咪档案
          </p>
          <button
            type="button"
            onClick={() => setEditor("cat")}
            className="text-sm font-light"
            style={{ color: "var(--color-accent-warm)" }}
            data-ui-interactive="true"
          >
            编辑
          </button>
        </div>

        <div className="px-5 pb-10 pt-2">
          <div
            className="relative overflow-hidden rounded-[28px] px-6 pt-7 pb-6"
            style={{
              background:
                "radial-gradient(circle at top, rgba(255, 176, 96, 0.16), transparent 38%), rgba(255,255,255,0.05)",
              border: "1px solid rgba(255,255,255,0.09)",
              boxShadow: "0 16px 60px rgba(0,0,0,0.22)",
            }}
          >
            <div className="absolute right-4 top-4 rounded-full px-3 py-1 text-xs font-light"
              style={{
                color: "var(--color-text-primary)",
                background: "rgba(255,255,255,0.08)",
              }}
            >
              {catStage === "adult" ? "更熟悉你了" : "正在慢慢熟悉你"}
            </div>

            <div className="flex flex-col items-center text-center">
              <LazyCatPreview3D
                archetype={computedProfile.cat.archetype}
                size={236}
                showHint={false}
                cameraY={0.5}
                cameraZ={7.6}
                cameraFov={23}
                diskY={-1.38}
                diskRadius={2.02}
                catHeight={1.58}
                catY={-0.58}
                catZ={-0.92}
              />
              <p className="mt-5 text-[28px] font-light tracking-[0.04em] font-display" style={{ color: "var(--color-text-primary)" }}>
                {computedProfile.cat.name}
              </p>
              <p className="mt-2 text-sm font-light leading-6 max-w-[280px]" style={{ color: "var(--color-text-secondary)" }}>
                {getHeroStatusLine(computedProfile)}
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-4">
            <SectionCard
              title="它今天的状态"
              actionLabel="编辑名字"
              onAction={() => setEditor("cat")}
            >
              <InfoRow
                label="陪伴性格"
                value={getArchetypeLabel(computedProfile.cat.archetype)}
              />
              <InfoRow
                label="当前状态"
                value={moodLabelMap[computedProfile.cat.mood]}
              />
              <InfoRow
                label="现在的姿态"
                value={bodyStateLabelMap[computedProfile.cat.bodyState]}
              />
              <TagList tags={stateTags} />
            </SectionCard>

            <SectionCard
              title="最初的你"
              actionLabel="调整偏好"
              onAction={() => setEditor("user")}
            >
              <InfoRow label="职业兴趣" value={computedProfile.user.interest} />
              <InfoRow label="MBTI" value={computedProfile.user.mbti} />
              <InfoRow label="最近在做" value={computedProfile.user.currentFocus} />
              <InfoRow label="性别" value={computedProfile.user.gender} />
              <div className="mt-4 grid grid-cols-2 gap-2">
                <MiniPill label="说话风格" value={toneLabelMap[computedProfile.user.preferredCatTone]} />
                <MiniPill
                  label="互动容忍度"
                  value={interactionLabelMap[computedProfile.user.interactionTolerance]}
                />
              </div>
            </SectionCard>

            <SectionCard
              title="OpenClaw 接入"
              actionLabel="连接设置"
              onAction={() => setEditor("openclaw")}
            >
              <div className="flex items-center justify-between rounded-2xl px-4 py-3"
                style={{
                  background: "rgba(255, 248, 238, 0.82)",
                  border: "1px solid rgba(129, 105, 77, 0.12)",
                }}
              >
                <div>
                  <p className="text-sm font-light" style={{ color: "var(--color-text-primary)" }}>
                    {getConnectionLabel(computedProfile.openclaw.connectionStatus)}
                  </p>
                  <p className="mt-1 text-xs font-light leading-5" style={{ color: "var(--color-text-secondary)" }}>
                    {computedProfile.openclaw.lastVerificationNote}
                  </p>
                </div>
                <StatusDot status={computedProfile.openclaw.connectionStatus} />
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2">
                <MiniPill label="陪伴模式" value={companionModeLabelMap[computedProfile.openclaw.mode]} />
                <MiniPill label="提醒强度" value={interventionLabelMap[computedProfile.openclaw.interventionLevel]} />
                <MiniPill label="说话偏向" value={silenceLabelMap[computedProfile.openclaw.silencePreference]} />
              </div>

              <div
                className="mt-4 rounded-2xl px-4 py-3"
                style={{
                  background: "rgba(255, 248, 238, 0.82)",
                  border: "1px solid rgba(129, 105, 77, 0.12)",
                }}
              >
                <p className="text-xs font-light" style={{ color: "var(--color-text-secondary)" }}>
                  memory 同步状态
                </p>
                <p className="mt-2 text-sm font-light" style={{ color: "var(--color-text-primary)" }}>
                  {getMemorySyncLabel(memorySync.status)}
                </p>
                <p className="mt-1 text-xs font-light leading-5" style={{ color: "var(--color-text-secondary)" }}>
                  {memorySync.note}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between rounded-2xl px-4 py-3"
                style={{
                  background: "rgba(255, 248, 238, 0.82)",
                  border: "1px solid rgba(129, 105, 77, 0.12)",
                }}
              >
                <div>
                  <p className="text-sm font-light" style={{ color: "var(--color-text-primary)" }}>
                    通信测试
                  </p>
                  <p className="mt-1 text-xs font-light" style={{ color: "var(--color-text-secondary)" }}>
                    先确认它真的能收到 iFlow 的消息，再决定后续让它接更多页面。
                  </p>
                </div>
                <button
                  onClick={handleTestConnection}
                  disabled={isTestingConnection}
                  className="rounded-full px-4 py-2 text-sm font-light transition-opacity"
                  style={{
                    color: "#12255f",
                    background: "var(--color-accent-warm)",
                    opacity: isTestingConnection ? 0.6 : 1,
                  }}
                >
                  {isTestingConnection ? "测试中…" : "测试连接"}
                </button>
              </div>

              {testReply && (
                <div
                  className="mt-3 rounded-2xl px-4 py-3"
                  style={{
                    background: "rgba(255, 248, 238, 0.82)",
                    border: "1px solid rgba(129, 105, 77, 0.12)",
                  }}
                >
                  <p className="text-xs font-light" style={{ color: "var(--color-text-secondary)" }}>
                    最近一次回传
                  </p>
                  <p className="mt-2 text-sm font-light leading-6 whitespace-pre-wrap" style={{ color: "var(--color-text-primary)" }}>
                    {testReply}
                  </p>
                </div>
              )}

              {memoryRecords[0] && (
                <div
                  className="mt-3 rounded-2xl px-4 py-3"
                  style={{
                    background: "rgba(255, 248, 238, 0.82)",
                    border: "1px solid rgba(129, 105, 77, 0.12)",
                  }}
                >
                  <p className="text-xs font-light" style={{ color: "var(--color-text-secondary)" }}>
                    最近一次记录
                  </p>
                  <div className="mt-2">
                    <HistoryRow
                      title={memoryRecords[0].title}
                      note={memoryRecords[0].note}
                      tone={memoryRecords[0].status === "success" ? "success" : "failed"}
                    />
                  </div>
                </div>
              )}
            </SectionCard>
          </div>
        </div>
      </div>

      <EditorSheet
        isOpen={editor === "cat"}
        title="编辑猫咪设定"
        onClose={() => setEditor(null)}
      >
        <FieldLabel label="猫咪名字" />
        <TextField
          value={profile.cat.name}
          onChange={(value) =>
            setProfile((prev) => ({ ...prev, cat: { ...prev.cat, name: value } }))
          }
          placeholder="给它起个名字"
        />

        <FieldLabel label="称呼偏好" />
        <TextField
          value={profile.cat.callPreference}
          onChange={(value) =>
            setProfile((prev) => ({
              ...prev,
              cat: { ...prev.cat, callPreference: value },
            }))
          }
          placeholder="比如：别太大声叫我"
        />

        <FieldLabel label="陪伴性格" />
        <ChoiceRow
          value={profile.cat.archetype}
          options={[
            { value: "quiet_guardian", label: "安静守护型" },
            { value: "gentle_nudger", label: "轻推行动型" },
            { value: "warm_empath", label: "温柔共情型" },
          ]}
          onChange={(value) =>
            setProfile((prev) => ({
              ...prev,
              cat: { ...prev.cat, archetype: value as CatProfileState["cat"]["archetype"] },
            }))
          }
        />

        <PrimaryButton
          label="保存猫咪设定"
          onClick={() => {
            commitPatch({ cat: profile.cat });
            setEditor(null);
          }}
        />
      </EditorSheet>

      <EditorSheet
        isOpen={editor === "user"}
        title="调整用户画像"
        onClose={() => setEditor(null)}
      >
        <FieldLabel label="职业兴趣" />
        <TextField
          value={profile.user.interest}
          onChange={(value) =>
            setProfile((prev) => ({ ...prev, user: { ...prev.user, interest: value } }))
          }
          placeholder="AI 产品 / 内容创作 / 设计"
        />

        <FieldLabel label="MBTI" />
        <TextField
          value={profile.user.mbti}
          onChange={(value) =>
            setProfile((prev) => ({ ...prev, user: { ...prev.user, mbti: value } }))
          }
          placeholder="INTJ"
        />

        <FieldLabel label="最近在做" />
        <TextField
          value={profile.user.currentFocus}
          onChange={(value) =>
            setProfile((prev) => ({
              ...prev,
              user: { ...prev.user, currentFocus: value },
            }))
          }
          placeholder="比如：雅思 + 内容创作"
        />

        <FieldLabel label="性别" />
        <TextField
          value={profile.user.gender}
          onChange={(value) =>
            setProfile((prev) => ({ ...prev, user: { ...prev.user, gender: value } }))
          }
          placeholder="可留空"
        />

        <FieldLabel label="猫咪说话风格" />
        <ChoiceRow
          value={profile.user.preferredCatTone}
          options={[
            { value: "quiet", label: "更安静" },
            { value: "gentle", label: "温柔平衡" },
            { value: "playful_soft", label: "稍微活泼一点" },
          ]}
          onChange={(value) =>
            setProfile((prev) => ({
              ...prev,
              user: { ...prev.user, preferredCatTone: value as PreferredCatTone },
            }))
          }
        />

        <FieldLabel label="互动容忍度" />
        <ChoiceRow
          value={profile.user.interactionTolerance}
          options={[
            { value: "low", label: "少打扰我" },
            { value: "medium", label: "正常" },
            { value: "high", label: "可以多一点回应" },
          ]}
          onChange={(value) =>
            setProfile((prev) => ({
              ...prev,
              user: {
                ...prev.user,
                interactionTolerance: value as InteractionTolerance,
              },
            }))
          }
        />

        <PrimaryButton
          label="保存用户画像"
          onClick={() => {
            commitPatch({ user: profile.user });
            setEditor(null);
          }}
        />
      </EditorSheet>

      <EditorSheet
        isOpen={editor === "openclaw"}
        title="OpenClaw 连接与陪伴"
        onClose={() => setEditor(null)}
      >
        <FieldLabel label="Gateway / Bridge 地址" />
        <TextField
          value={profile.openclaw.baseUrl}
          onChange={(value) =>
            setProfile((prev) => ({
              ...prev,
              openclaw: { ...prev.openclaw, baseUrl: value },
            }))
          }
          placeholder={DEFAULT_OPENCLAW_URL}
        />

        <button
          type="button"
          onClick={() =>
            setProfile((prev) => ({
              ...prev,
              openclaw: { ...prev.openclaw, baseUrl: DEFAULT_OPENCLAW_URL },
            }))
          }
          className="mt-2 text-xs font-light self-start"
          style={{ color: "var(--color-accent-warm)" }}
        >
          一键填入当前云端地址
        </button>

        <FieldLabel label="Token / API Key" />
        <TextField
          value={profile.openclaw.apiKey}
          onChange={(value) =>
            setProfile((prev) => ({
              ...prev,
              openclaw: { ...prev.openclaw, apiKey: value },
            }))
          }
          placeholder="输入 OpenClaw gateway token"
          type="password"
        />
        <p className="text-xs font-light leading-5" style={{ color: "var(--color-text-secondary)" }}>
          地址可以预填，但 token 不会默认提供，需要你自己输入，并只保存在本地浏览器里。
        </p>

        <FieldLabel label="Workspace ID" />
        <TextField
          value={profile.openclaw.workspaceId}
          onChange={(value) =>
            setProfile((prev) => ({
              ...prev,
              openclaw: { ...prev.openclaw, workspaceId: value },
            }))
          }
          placeholder="可选，用来标记当前陪伴空间"
        />

        <FieldLabel label="陪伴模式" />
        <ChoiceRow
          value={profile.openclaw.mode}
          options={[
            { value: "companion", label: "安静陪伴" },
            { value: "focus_guard", label: "专注守护" },
            { value: "gentle_push", label: "轻推开始" },
          ]}
          onChange={(value) =>
            setProfile((prev) => ({
              ...prev,
              openclaw: { ...prev.openclaw, mode: value as CompanionMode },
            }))
          }
        />

        <FieldLabel label="提醒强度" />
        <ChoiceRow
          value={profile.openclaw.interventionLevel}
          options={[
            { value: "low", label: "几乎不提醒" },
            { value: "medium", label: "轻提醒" },
            { value: "high", label: "稍多一点" },
          ]}
          onChange={(value) =>
            setProfile((prev) => ({
              ...prev,
              openclaw: {
                ...prev.openclaw,
                interventionLevel: value as InterventionLevel,
              },
            }))
          }
        />

        <FieldLabel label="说话偏向" />
        <ChoiceRow
          value={profile.openclaw.silencePreference}
          options={[
            { value: "prefer_quiet", label: "更安静" },
            { value: "balanced", label: "平衡一点" },
            { value: "more_active", label: "更主动" },
          ]}
          onChange={(value) =>
            setProfile((prev) => ({
              ...prev,
              openclaw: {
                ...prev.openclaw,
                silencePreference: value as SilencePreference,
              },
            }))
          }
        />

        <ToggleRow
          label="启用碎片任务轻推"
          checked={profile.openclaw.microTaskEnabled}
          onChange={(checked) =>
            setProfile((prev) => ({
              ...prev,
              openclaw: { ...prev.openclaw, microTaskEnabled: checked },
            }))
          }
        />
        <ToggleRow
          label="启用安抚式回应"
          checked={profile.openclaw.sootheEnabled}
          onChange={(checked) =>
            setProfile((prev) => ({
              ...prev,
              openclaw: { ...prev.openclaw, sootheEnabled: checked },
            }))
          }
        />

        <PrimaryButton
          label="保存连接设置"
          onClick={() => {
            commitPatch({ openclaw: profile.openclaw });
            setEditor(null);
          }}
        />
      </EditorSheet>
    </div>
  );
}

function SectionCard({
  title,
  actionLabel,
  onAction,
  children,
}: {
  title: string;
  actionLabel: string;
  onAction: () => void;
  children: React.ReactNode;
}) {
  return (
    <section
      className="rounded-[24px] px-5 py-5"
      style={{
        background: "rgba(255, 248, 238, 0.8)",
        border: "1px solid rgba(129, 105, 77, 0.12)",
      }}
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-light" style={{ color: "var(--color-text-primary)" }}>
          {title}
        </h2>
        <button
          onClick={onAction}
          className="text-xs font-light"
          style={{ color: "var(--color-accent-warm)" }}
        >
          {actionLabel}
        </button>
      </div>
      {children}
    </section>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2">
      <span className="text-xs font-light" style={{ color: "var(--color-text-secondary)" }}>
        {label}
      </span>
      <span
        className="text-sm font-light text-right leading-6"
        style={{ color: "var(--color-text-primary)" }}
      >
        {value}
      </span>
    </div>
  );
}

function TagList({ tags }: { tags: string[] }) {
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {tags.map((tag) => (
        <span
          key={tag}
        className="rounded-full px-3 py-1.5 text-xs font-light"
        style={{
            background: "rgba(255, 248, 238, 0.86)",
            color: "var(--color-text-primary)",
            border: "1px solid rgba(129, 105, 77, 0.12)",
          }}
        >
          {tag}
        </span>
      ))}
    </div>
  );
}

function MiniPill({ label, value }: { label: string; value: string }) {
  return (
    <div
      className="rounded-2xl px-4 py-3"
      style={{
        background: "rgba(255, 248, 238, 0.86)",
        border: "1px solid rgba(129, 105, 77, 0.12)",
      }}
    >
      <p className="text-[11px] font-light" style={{ color: "var(--color-text-secondary)" }}>
        {label}
      </p>
      <p className="mt-1 text-sm font-light" style={{ color: "var(--color-text-primary)" }}>
        {value}
      </p>
    </div>
  );
}

function StatusDot({ status }: { status: ConnectionStatus }) {
  const color =
    status === "connected"
      ? "#7BE495"
      : status === "auth_error"
        ? "#FFB060"
      : status === "disconnected"
        ? "#FF8FA0"
        : "rgba(255,255,255,0.3)";

  return (
    <span
      className="inline-block h-3 w-3 rounded-full"
      style={{ background: color, boxShadow: `0 0 16px ${color}` }}
    />
  );
}

function EditorSheet({
  isOpen,
  title,
  onClose,
  children,
}: {
  isOpen: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      className="absolute inset-0 z-[70] transition-opacity"
      style={{
        opacity: isOpen ? 1 : 0,
        pointerEvents: isOpen ? "auto" : "none",
      }}
    >
      <div
        className="absolute inset-0"
        onClick={onClose}
        style={{ background: "rgba(92, 74, 56, 0.18)" }}
      />
      <div
        className="absolute inset-x-4 bottom-4 max-h-[78vh] overflow-y-auto rounded-[28px] px-5 pb-5 pt-4"
        style={{
          background: "rgba(244, 235, 220, 0.9)",
          border: "1px solid rgba(120, 96, 72, 0.14)",
          boxShadow: "0 -18px 50px rgba(83, 59, 33, 0.14)",
          backdropFilter: "blur(18px)",
        }}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-light" style={{ color: "var(--color-text-primary)" }}>
            {title}
          </h3>
          <button
            onClick={onClose}
            className="text-sm font-light"
            style={{ color: "var(--color-text-secondary)" }}
          >
            关闭
          </button>
        </div>
        <div className="flex flex-col gap-3">{children}</div>
      </div>
    </div>
  );
}

function FieldLabel({ label }: { label: string }) {
  return (
    <label className="mt-2 text-xs font-light" style={{ color: "var(--color-text-secondary)" }}>
      {label}
    </label>
  );
}

function TextField({
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  type?: "text" | "password";
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={(event) => onChange(event.currentTarget.value)}
      placeholder={placeholder}
      className="w-full rounded-2xl px-4 py-3 outline-none"
      style={{
        background: "rgba(255, 248, 238, 0.88)",
        color: "var(--color-text-primary)",
        border: "1px solid rgba(129, 105, 77, 0.16)",
      }}
    />
  );
}

function ChoiceRow({
  value,
  options,
  onChange,
}: {
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className="rounded-full px-4 py-2 text-sm font-light transition-colors"
            style={{
              background: active ? "var(--color-accent-warm)" : "rgba(255, 248, 238, 0.86)",
              color: active ? "#3e2a16" : "var(--color-text-primary)",
              border: active
                ? "1px solid rgba(255, 176, 96, 0.28)"
                : "1px solid rgba(129, 105, 77, 0.12)",
            }}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="flex items-center justify-between rounded-2xl px-4 py-3"
      style={{
        background: "rgba(255, 248, 238, 0.86)",
        border: "1px solid rgba(129, 105, 77, 0.12)",
      }}
    >
      <span className="text-sm font-light" style={{ color: "var(--color-text-primary)" }}>
        {label}
      </span>
      <span
        className="relative inline-flex h-7 w-12 rounded-full transition-colors"
        style={{
          background: checked ? "var(--color-accent-warm)" : "rgba(255,255,255,0.18)",
        }}
      >
        <span
          className="absolute top-1 h-5 w-5 rounded-full bg-white transition-transform"
          style={{ left: 4, transform: checked ? "translateX(20px)" : "translateX(0)" }}
        />
      </span>
    </button>
  );
}

function PrimaryButton({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-3 rounded-2xl px-4 py-3 text-sm font-light"
      style={{
        background: "var(--color-accent-warm)",
        color: "#3e2a16",
      }}
    >
      {label}
    </button>
  );
}

const moodLabelMap: Record<CatProfileState["cat"]["mood"], string> = {
  calm: "今天比较安静",
  curious: "正在观察你",
  sleepy: "有点困",
  soft_concern: "更想接住你的疲惫",
  content: "很放松",
};

const bodyStateLabelMap: Record<CatProfileState["cat"]["bodyState"], string> = {
  curled: "蜷着陪你",
  sitting: "安静坐着",
  leaning: "轻轻靠近",
  stretching: "舒展开一点了",
  dozing: "有点想打盹",
};

const toneLabelMap: Record<PreferredCatTone, string> = {
  quiet: "更安静",
  gentle: "温柔平衡",
  playful_soft: "稍微活泼一点",
};

const interactionLabelMap: Record<InteractionTolerance, string> = {
  low: "少打扰我",
  medium: "正常",
  high: "可以多一点回应",
};

const companionModeLabelMap: Record<CompanionMode, string> = {
  companion: "安静陪伴",
  focus_guard: "专注守护",
  gentle_push: "轻推开始",
};

const interventionLabelMap: Record<InterventionLevel, string> = {
  low: "几乎不提醒",
  medium: "轻提醒",
  high: "稍多一点",
};

const silenceLabelMap: Record<SilencePreference, string> = {
  prefer_quiet: "更安静",
  balanced: "平衡一点",
  more_active: "更主动",
};

function getMemorySyncLabel(status: "idle" | "syncing" | "success" | "failed") {
  if (status === "syncing") return "正在同步 memory";
  if (status === "success") return "memory 已同步";
  if (status === "failed") return "memory 同步失败";
  return "memory 还没同步过";
}

function HistoryRow({
  title,
  note,
  tone,
}: {
  title: string;
  note: string;
  tone: "success" | "failed" | "neutral";
}) {
  const accent =
    tone === "success"
      ? "#7BE495"
      : tone === "failed"
        ? "#FF8FA0"
        : "rgba(255,255,255,0.4)";

  return (
    <div
      className="rounded-2xl px-3 py-3"
      style={{
        background: "rgba(255, 248, 238, 0.86)",
        border: `1px solid ${accent}`,
      }}
    >
      <p className="text-[11px] font-light" style={{ color: "var(--color-text-secondary)" }}>
        {title}
      </p>
      <p className="mt-1 text-sm font-light leading-6" style={{ color: "var(--color-text-primary)" }}>
        {note}
      </p>
    </div>
  );
}
