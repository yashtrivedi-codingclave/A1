"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { CheckCircle, Loader2 } from "lucide-react";
import { toast } from "react-toastify";
import { useSubmitContactMutation } from "@/lib/services/api";
import { getApiErrorMessage } from "@/lib/api-error";
import { ConsentCheckbox } from "@/components/legal/consent-checkbox";

const schema = z.object({
  name:    z.string().min(2, "Name is required"),
  email:   z.string().email("Valid email required"),
  phone:   z.string().optional(),
  subject: z.string().min(2, "Subject is required"),
  message: z.string().min(10, "Please write at least 10 characters"),
  consent: z.boolean().refine((value) => value, "Please accept the policies to continue"),
});

type FormData = z.infer<typeof schema>;

export function ContactForm() {
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitContact, { isLoading: isSending }] = useSubmitContactMutation();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<FormData>({ resolver: zodResolver(schema), defaultValues: { consent: false } });

  async function onSubmit(data: FormData) {
    setServerError(null);
    try {
      await submitContact(data).unwrap();
      setSubmitted(true);
      reset();
      toast.success("Message sent! We'll get back to you soon.");
    } catch (cause) {
      const msg = getApiErrorMessage(cause, "Submission failed. Please try again.");
      setServerError(msg);
      toast.error(msg);
    }
  }

  if (submitted) {
    return (
      <div className="flex flex-col items-center gap-4 py-12 text-center">
        <CheckCircle size={48} className="text-[var(--navy-700)]" aria-hidden />
        <h3 className="font-bold text-xl">Message Sent!</h3>
        <p className="text-[var(--muted-foreground)]">
          Thanks for reaching out. We&apos;ll get back to you as soon as possible.
        </p>
        <Button variant="outline" size="md" onClick={() => setSubmitted(false)}>
          Send Another Message
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="name">Name *</Label>
          <Input
            id="name"
            placeholder="Your name"
            autoComplete="name"
            onKeyDown={(e) => { if (!/^[a-zA-Z\s]$/.test(e.key) && e.key.length === 1) e.preventDefault(); }}
            {...register("name")}
          />
          {errors.name && <p className="text-xs text-[var(--destructive)]">{errors.name.message}</p>}
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email">Email *</Label>
          <Input id="email" type="email" placeholder="your@email.com" autoComplete="email" {...register("email")} />
          {errors.email && <p className="text-xs text-[var(--destructive)]">{errors.email.message}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="phone">Phone (optional)</Label>
          <Input
            id="phone"
            type="tel"
            placeholder="(000) 000-0000"
            autoComplete="tel"
            onKeyDown={(e) => { if (!/^[0-9]$/.test(e.key) && e.key.length === 1) e.preventDefault(); }}
            {...register("phone")}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="subject">Subject *</Label>
          <Input id="subject" placeholder="e.g. Pallet inquiry" {...register("subject")} />
          {errors.subject && <p className="text-xs text-[var(--destructive)]">{errors.subject.message}</p>}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="message">Message *</Label>
        <textarea
          id="message"
          rows={5}
          placeholder="Tell us how we can help..."
          className="flex w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-white px-4 py-3 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--ring)] focus:border-transparent disabled:opacity-50 resize-y min-h-[120px]"
          {...register("message")}
        />
        {errors.message && <p className="text-xs text-[var(--destructive)]">{errors.message.message}</p>}
      </div>

      <ConsentCheckbox id="contact-consent" error={errors.consent?.message} purpose="reply to my message" {...register("consent")} />

      {serverError && (
        <p className="rounded bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
          {serverError}
        </p>
      )}

      <Button
        type="submit"
        variant="primary"
        size="lg"
        disabled={isSubmitting || isSending}
        className="self-start"
      >
        {isSubmitting || isSending ? (
          <><Loader2 size={15} className="animate-spin" /> Sending…</>
        ) : "Send Message"}
      </Button>
    </form>
  );
}
