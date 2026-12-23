import React, { FormEvent, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  Check,
  Clock,
  Copy,
  FileText,
  Mail,
  MapPin,
  Phone,
  Send,
} from 'lucide-react';
import { useRealtimeClock } from '../hooks/useRealtimeClock';
import { useLanguage } from '../i18n/LanguageContext';
import { createContactMessageRecord } from '../lib/portfolioService';
import {
  FIELD_LIMITS,
  ProfileData,
  VALID_EMAIL_REGEX,
} from '../types/portfolio';
import { RevealBlock } from './MotionPrimitives';

interface ContactViewProps {
  profile: ProfileData;
}

const inputClass =
  'w-full px-4 py-3 rounded-xl border border-neutral-200 dark:border-zinc-800 bg-white dark:bg-[#09090B] text-sm text-neutral-950 dark:text-neutral-50 placeholder:text-neutral-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-neutral-950 dark:focus:border-white focus:ring-1 focus:ring-neutral-950 dark:focus:ring-white transition-colors';

const labelClass =
  'block font-mono text-[11px] uppercase tracking-[0.16em] text-neutral-500 dark:text-zinc-400 mb-2';

export function ContactView({ profile }: ContactViewProps) {
  const { t } = useLanguage();
  const clock = useRealtimeClock();

  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resultInfo, setResultInfo] = useState<{
    emailed: boolean;
    deliveryMode: string;
    detail: string;
  } | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const handleSelectTopic = (topic: string) => {
    setSubject(topic);
    if (errorMsg) setErrorMsg(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setResultInfo(null);

    const cleanName = senderName.trim();
    const cleanEmail = senderEmail.trim();
    const cleanSubject = subject.trim();
    const cleanMessage = message.trim();

    if (cleanName.length < 2) {
      setErrorMsg(t.contact.validationName);
      return;
    }
    if (!VALID_EMAIL_REGEX.test(cleanEmail)) {
      setErrorMsg(t.contact.validationEmail);
      return;
    }
    if (cleanSubject.length < 2) {
      setErrorMsg(t.contact.validationSubject);
      return;
    }
    if (cleanMessage.length < 10) {
      setErrorMsg(t.contact.validationMessage);
      return;
    }

    setSubmitting(true);
    try {
      let emailed = false;
      let deliveryMode = 'stored_only';
      let detail = t.contact.savedOnlyDetail;
      let storedInServerDb = false;

      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderName: cleanName,
          senderEmail: cleanEmail,
          subject: cleanSubject,
          message: cleanMessage,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || t.contact.submitError);
      }

      emailed = Boolean(data.emailed);
      deliveryMode = String(data.deliveryMode || 'stored_only');
      storedInServerDb = Boolean(data.storedInServerDb);
      detail = emailed ? t.contact.emailedDetail : t.contact.fallbackDetail;

      if (!storedInServerDb) {
        try {
          await createContactMessageRecord({
            senderName: cleanName,
            senderEmail: cleanEmail,
            subject: cleanSubject,
            message: cleanMessage,
          });
        } catch {
          // Email notification already handled cleanly
        }
      }

      setResultInfo({ emailed, deliveryMode, detail });
      setSenderName('');
      setSenderEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.contact.submitError);
    } finally {
      setSubmitting(false);
    }
  };

  const socialLinks = [
    profile.linkedinUrl ? { label: 'LinkedIn', href: profile.linkedinUrl } : null,
    profile.githubUrl ? { label: 'GitHub', href: profile.githubUrl } : null,
    profile.portfolioUrl ? { label: 'Website', href: profile.portfolioUrl } : null,
    profile.twitterUrl ? { label: 'X / Twitter', href: profile.twitterUrl } : null,
    profile.instagramUrl ? { label: 'Instagram', href: profile.instagramUrl } : null,
    profile.resumeUrl ? { label: t.contact.resumeLink, href: profile.resumeUrl } : null,
  ].filter((item): item is { label: string; href: string } => Boolean(item));

  return (
    <section className="bg-white dark:bg-[#09090B] text-neutral-950 dark:text-neutral-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-14 sm:pt-20 pb-20 sm:pb-28 space-y-14 sm:space-y-16">
        {/* Editorial Hero Header */}
        <header className="space-y-10 pb-12 border-b border-neutral-200 dark:border-zinc-800">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col lg:flex-row lg:items-end justify-between gap-8"
          >
            <div className="max-w-3xl space-y-4">
              <p className="font-mono text-xs uppercase tracking-[0.24em] text-neutral-500 dark:text-zinc-400">
                {t.contact.eyebrow} · {clock.yearLabel}
              </p>
              <h1 className="font-display text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-[-0.04em] leading-[0.98] text-neutral-950 dark:text-neutral-50">
                {t.contact.title}
              </h1>
              <p className="text-base sm:text-lg text-neutral-600 dark:text-zinc-400 max-w-2xl leading-relaxed">
                {t.contact.description}
              </p>
            </div>

            {/* Live Editorial Status Metadata */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-x-8 gap-y-5 pt-4 lg:pt-0 shrink-0 border-t lg:border-t-0 border-neutral-200 dark:border-zinc-800">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-400 dark:text-zinc-500">
                  {t.contact.localTimeLabel}
                </p>
                <p className="mt-1.5 font-mono text-sm sm:text-base font-medium tabular-nums text-neutral-950 dark:text-neutral-50 inline-flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-neutral-400 dark:text-zinc-500" />
                  {clock.time}
                </p>
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-400 dark:text-zinc-500">
                  {t.contact.responseLabel}
                </p>
                <p className="mt-1.5 font-mono text-sm sm:text-base font-medium text-neutral-950 dark:text-neutral-50">
                  {t.contact.responseValue}
                </p>
              </div>
              <div className="col-span-2 sm:col-span-1 lg:col-span-2 xl:col-span-1">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-400 dark:text-zinc-500">
                  {t.contact.availabilityLabel}
                </p>
                <p className="mt-1.5 font-mono text-xs sm:text-sm font-medium text-neutral-950 dark:text-neutral-50 truncate max-w-[240px]">
                  {profile.availability}
                </p>
              </div>
            </div>
          </motion.div>
        </header>

        {/* Two-Column Editorial Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left Column: Direct Channels */}
          <RevealBlock direction="left" className="lg:col-span-5 space-y-10">
            <div className="space-y-2">
              <p className="font-mono text-xs uppercase tracking-[0.22em] text-neutral-500 dark:text-zinc-400">
                02 / {t.contact.directTitle}
              </p>
              <p className="text-sm sm:text-base text-neutral-600 dark:text-zinc-400 leading-relaxed">
                {t.contact.directSubtitle}
              </p>
            </div>

            <div className="divide-y divide-neutral-200 dark:divide-zinc-800 border-t border-b border-neutral-200 dark:border-zinc-800">
              {/* Email Row */}
              <div className="py-6 space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-neutral-500 dark:text-zinc-400 inline-flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5" />
                    {t.contact.emailLabel}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    aria-label="Copy email address"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-neutral-200 dark:border-zinc-800 bg-neutral-50 dark:bg-[#111113] font-mono text-[11px] uppercase tracking-wider text-neutral-700 dark:text-zinc-300 hover:bg-neutral-950 hover:text-white hover:border-neutral-950 dark:hover:bg-white dark:hover:text-neutral-950 dark:hover:border-white transition-colors cursor-pointer"
                  >
                    {copiedEmail ? (
                      <>
                        <Check className="w-3 h-3" />
                        {t.common.copied}
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        {t.common.copy}
                      </>
                    )}
                  </button>
                </div>
                <a
                  href={`mailto:${profile.email}`}
                  className="block font-display text-lg sm:text-xl font-semibold text-neutral-950 dark:text-neutral-50 hover:opacity-70 transition-opacity break-all"
                >
                  {profile.email}
                </a>
              </div>

              {/* Phone Row */}
              <div className="py-6 space-y-2">
                <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-neutral-500 dark:text-zinc-400 inline-flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5" />
                  {t.contact.phoneLabel}
                </span>
                <a
                  href={`tel:${profile.phone.replace(/\s+/g, '')}`}
                  className="block font-mono text-base sm:text-lg font-medium tabular-nums text-neutral-950 dark:text-neutral-50 hover:opacity-70 transition-opacity"
                >
                  {profile.phone}
                </a>
              </div>

              {/* Location Row */}
              <div className="py-6 space-y-2">
                <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-neutral-500 dark:text-zinc-400 inline-flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5" />
                  {t.contact.locationLabel}
                </span>
                <p className="font-display text-lg sm:text-xl font-semibold text-neutral-950 dark:text-neutral-50">
                  {profile.location}
                </p>
              </div>
            </div>

            {/* External Links */}
            {socialLinks.length > 0 && (
              <div className="space-y-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-neutral-500 dark:text-zinc-400">
                  {t.contact.socialLabel}
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {socialLinks.map((link) => (
                    <a
                      key={link.label}
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-[#111113] font-mono text-xs uppercase tracking-wider text-neutral-900 dark:text-neutral-100 hover:bg-neutral-950 hover:text-white hover:border-neutral-950 dark:hover:bg-white dark:hover:text-neutral-950 dark:hover:border-white transition-colors"
                    >
                      {link.label === t.contact.resumeLink && (
                        <FileText className="w-3.5 h-3.5" />
                      )}
                      {link.label}
                      <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </RevealBlock>

          {/* Right Column: Editorial Inquiry Form */}
          <RevealBlock direction="right" delay={0.06} className="lg:col-span-7">
            <div className="rounded-2xl border border-neutral-200 dark:border-zinc-800 bg-neutral-50 dark:bg-[#111113] p-6 sm:p-10 space-y-8">
              <div className="space-y-2 pb-6 border-b border-neutral-200 dark:border-zinc-800">
                <p className="font-mono text-xs uppercase tracking-[0.22em] text-neutral-500 dark:text-zinc-400">
                  {t.contact.formEyebrow}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-neutral-950 dark:text-neutral-50">
                  {t.contact.formTitle}
                </h2>
              </div>

              {resultInfo ? (
                <div
                  role="status"
                  className="py-10 space-y-6 text-left"
                >
                  <div className="w-12 h-12 rounded-full bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 flex items-center justify-center">
                    <Check className="w-5 h-5" />
                  </div>
                  <div className="space-y-2 max-w-lg">
                    <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-neutral-950 dark:text-neutral-50">
                      {t.contact.receivedTitle}
                    </h3>
                    <p className="text-sm sm:text-base text-neutral-600 dark:text-zinc-400 leading-relaxed">
                      {resultInfo.detail}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setResultInfo(null)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-[#09090B] font-mono text-xs uppercase tracking-wider text-neutral-900 dark:text-neutral-100 hover:bg-neutral-950 hover:text-white hover:border-neutral-950 dark:hover:bg-white dark:hover:text-neutral-950 dark:hover:border-white transition-colors cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {t.contact.sendAnother}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6" noValidate>
                  {/* Quick Inquiry Topics */}
                  <div className="space-y-2.5">
                    <p className={labelClass}>{t.contact.topicsLabel}</p>
                    <div className="flex flex-wrap gap-2">
                      {t.contact.topics.map((topic) => {
                        const isSelected = subject.trim().toLowerCase() === topic.toLowerCase();
                        return (
                          <button
                            key={topic}
                            type="button"
                            onClick={() => handleSelectTopic(topic)}
                            className={`px-3.5 py-1.5 rounded-full border font-mono text-[11px] uppercase tracking-wider transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-neutral-950 text-white border-neutral-950 dark:bg-white dark:text-neutral-950 dark:border-white'
                                : 'bg-white dark:bg-[#09090B] text-neutral-600 dark:text-zinc-400 border-neutral-200 dark:border-zinc-800 hover:border-neutral-950 dark:hover:border-white hover:text-neutral-950 dark:hover:text-white'
                            }`}
                          >
                            {topic}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Name & Email */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label htmlFor="contact-name" className={labelClass}>
                        {t.contact.nameLabel}
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        required
                        maxLength={FIELD_LIMITS.CONTACT_NAME}
                        value={senderName}
                        onChange={(e) => setSenderName(e.target.value)}
                        placeholder={t.contact.namePlaceholder}
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label htmlFor="contact-email" className={labelClass}>
                        {t.contact.emailInputLabel}
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        required
                        maxLength={FIELD_LIMITS.CONTACT_EMAIL}
                        value={senderEmail}
                        onChange={(e) => setSenderEmail(e.target.value)}
                        placeholder={t.contact.emailPlaceholder}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  {/* Subject */}
                  <div>
                    <label htmlFor="contact-subject" className={labelClass}>
                      {t.contact.subjectLabel}
                    </label>
                    <input
                      id="contact-subject"
                      type="text"
                      required
                      maxLength={FIELD_LIMITS.CONTACT_SUBJECT}
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder={t.contact.subjectPlaceholder}
                      className={inputClass}
                    />
                  </div>

                  {/* Message */}
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <label
                        htmlFor="contact-message"
                        className="font-mono text-[11px] uppercase tracking-[0.16em] text-neutral-500 dark:text-zinc-400"
                      >
                        {t.contact.messageLabel}
                      </label>
                      <span className="font-mono text-[11px] tabular-nums text-neutral-400 dark:text-zinc-500">
                        {message.length}/{FIELD_LIMITS.CONTACT_MESSAGE} {t.contact.charactersLabel}
                      </span>
                    </div>
                    <textarea
                      id="contact-message"
                      required
                      rows={6}
                      maxLength={FIELD_LIMITS.CONTACT_MESSAGE}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={t.contact.messagePlaceholder}
                      className={`${inputClass} resize-y min-h-[140px]`}
                    />
                  </div>

                  {errorMsg && (
                    <div
                      role="alert"
                      className="rounded-xl border border-rose-300 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs font-mono text-rose-700 dark:text-rose-200"
                    >
                      {errorMsg}
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="group inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 hover:opacity-85 disabled:opacity-50 font-mono text-xs uppercase tracking-[0.16em] cursor-pointer transition-opacity"
                    >
                      <Send className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      {submitting ? t.contact.sendingBtn : t.contact.sendBtn}
                    </button>

                    <span className="font-mono text-[11px] text-neutral-400 dark:text-zinc-500">
                      {profile.email}
                    </span>
                  </div>
                </form>
              )}
            </div>
          </RevealBlock>
        </div>
      </div>
    </section>
  );
}
