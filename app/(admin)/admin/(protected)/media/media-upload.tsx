"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Upload, CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { useUploadAdminImageMutation } from "@/lib/services/api";
import { getApiErrorMessage } from "@/lib/api-error";

type Status = "idle" | "uploading" | "done" | "error";

export function MediaUpload() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");
  const [dragging, setDragging] = useState(false);
  const [uploadImage] = useUploadAdminImageMutation();

  async function upload(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;

    setStatus("uploading");
    setMessage("");

    const form = new FormData();
    form.append("file", file);

    try {
      const json = await uploadImage(form).unwrap();
      if (!json.asset?.url) {
        const msg = json.error ?? "Upload failed";
        setStatus("error");
        setMessage(msg);
        toast.error(msg);
        return;
      }

      setStatus("done");
      setMessage(`${file.name} uploaded`);
      toast.success(`${file.name} uploaded!`);
      router.refresh();

      setTimeout(() => {
        setStatus("idle");
        setMessage("");
        if (inputRef.current) inputRef.current.value = "";
      }, 3000);
    } catch (cause) {
      const msg = getApiErrorMessage(cause, "Upload failed — please try again");
      setStatus("error");
      setMessage(msg);
      toast.error(msg);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif,video/mp4"
        className="sr-only"
        onChange={(e) => upload(e.target.files)}
      />

      {/* Drop zone */}
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          upload(e.dataTransfer.files);
        }}
        disabled={status === "uploading"}
        className={[
          "flex flex-col items-center justify-center gap-3 rounded-[var(--radius-lg)]",
          "border-2 border-dashed p-10 text-center transition-colors cursor-pointer",
          "disabled:cursor-not-allowed disabled:opacity-60",
          dragging
            ? "border-[var(--navy-700)] bg-[var(--navy-50)]"
            : "border-[var(--border)] hover:border-[var(--navy-400)] hover:bg-[var(--muted)]",
        ].join(" ")}
      >
        {status === "uploading" ? (
          <Loader2 size={32} className="text-[var(--navy-700)] animate-spin" aria-hidden />
        ) : status === "done" ? (
          <CheckCircle size={32} className="text-[var(--navy-700)]" aria-hidden />
        ) : status === "error" ? (
          <AlertCircle size={32} className="text-[var(--destructive)]" aria-hidden />
        ) : (
          <Upload size={32} className="text-[var(--muted-foreground)]" aria-hidden />
        )}

        <div>
          <p className="font-semibold text-sm">
            {status === "uploading"
              ? "Uploading…"
              : status === "done"
              ? "Uploaded!"
              : status === "error"
              ? "Upload failed"
              : "Click or drag a file here"}
          </p>
          {status === "idle" && (
            <p className="text-xs text-[var(--muted-foreground)] mt-1">
              JPEG, PNG, WebP, GIF, AVIF, MP4 · max 10 MB
            </p>
          )}
          {message && (
            <p
              className={`text-xs mt-1 ${
                status === "error" ? "text-[var(--destructive)]" : "text-[var(--muted-foreground)]"
              }`}
            >
              {message}
            </p>
          )}
        </div>
      </button>

      <div className="flex justify-end">
        <Button
          variant="primary"
          size="sm"
          onClick={() => inputRef.current?.click()}
          disabled={status === "uploading"}
        >
          {status === "uploading" ? (
            <><Loader2 size={14} className="animate-spin" aria-hidden /> Uploading…</>
          ) : (
            <><Upload size={14} aria-hidden /> Upload File</>
          )}
        </Button>
      </div>
    </div>
  );
}
