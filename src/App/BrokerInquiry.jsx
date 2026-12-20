import { useRef, useState } from 'react';
import { Button, Checkbox, Modal, Paper, Stack, Text, Textarea, TextInput, Title } from '@mantine/core';
import { inquiryLimits, sendBrokerInquiry, validateInquiry } from './inquiry.js';
import styles from './BrokerInquiry.module.css';

export default function BrokerInquiry() {
  const [opened, setOpened] = useState(false);
  const [errors, setErrors] = useState({});
  const [submission, setSubmission] = useState(null);
  const [sending, setSending] = useState(false);
  const inProgress = useRef(false);

  async function submit(event) {
    event.preventDefault();
    if (inProgress.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const values = Object.fromEntries(['name', 'email', 'phone', 'message'].map((name) => [name, String(data.get(name) ?? '').trim()]));
    const fieldErrors = validateInquiry({ ...values, lotOrPhase: '' }, { requireMessage: false });
    if (!data.has('consent')) fieldErrors.consent = 'Please agree before requesting an introduction.';
    setErrors(fieldErrors);
    setSubmission(null);
    const firstError = Array.from(form.elements).find(({ name }) => fieldErrors[name]);
    if (firstError) {
      firstError.focus();
      return;
    }
    Object.entries(values).forEach(([name, value]) => data.set(name, value));
    data.set('inquiryType', 'Mortgage broker introduction');
    data.set('consent', 'I agree that The Shores may share my contact details and message with its mortgage broker to respond to this request.');
    inProgress.current = true;
    setSending(true);
    try {
      const error = await sendBrokerInquiry(data);
      if (error) setSubmission({ error });
      else {
        form.reset();
        setSubmission({ success: true });
      }
    } catch {
      setSubmission({ error: 'We couldn’t confirm delivery. Please try again.' });
    } finally {
      inProgress.current = false;
      setSending(false);
    }
  }

  function fieldProps(name) {
    return { name, maxLength: inquiryLimits[name], error: errors[name], readOnly: sending, size: 'md' };
  }

  function clearError(event) {
    const { name } = event.target;
    setErrors((current) => ({ ...current, [name]: undefined }));
    setSubmission(null);
  }

  function close() {
    if (inProgress.current) return;
    setOpened(false);
    setErrors({});
    setSubmission(null);
  }

  return (
    <>
      <Paper component="section" aria-labelledby="broker-heading" radius="md" className={styles.card}>
        <div className={styles.copy}>
          <Text className={styles.eyebrow}>Your next step</Text>
          <Title order={2} id="broker-heading">Explore your financing options</Title>
          <Text>Bring your lake-life plans one step closer. Request an introduction to The Shores’ mortgage broker.</Text>
        </div>
        <Button radius={999} size="md" onClick={() => setOpened(true)}>Connect with a broker</Button>
      </Paper>
      <Modal
        opened={opened}
        onClose={close}
        title="Connect with a mortgage broker"
        centered
        size="lg"
        radius="lg"
        closeOnClickOutside={!sending}
        closeOnEscape={!sending}
        closeButtonProps={{ 'aria-label': 'Close broker request', disabled: sending }}
      >
        <form onSubmit={submit} onChange={clearError} noValidate aria-label="Mortgage broker introduction">
          <Stack gap="md">
            <Text size="sm">Leave your details to request a conversation about financing a lot at The Shores.</Text>
            <TextInput {...fieldProps('name')} label="Name" autoComplete="name" required />
            <TextInput {...fieldProps('email')} label="Email" type="email" autoComplete="email" required />
            <TextInput {...fieldProps('phone')} label="Phone (optional)" type="tel" autoComplete="tel" />
            <Textarea {...fieldProps('message')} label="Message (optional)" rows={3} />
            <Checkbox
              name="consent"
              label="I agree that The Shores may share my contact details and message with its mortgage broker to respond to this request."
              error={errors.consent}
              disabled={sending}
              required
            />
            <Button type="submit" radius={999} size="md" loading={sending} className={styles.submit}>Request an introduction</Button>
            {submission?.error && <Text role="alert" size="sm" c="red.8">{submission.error}</Text>}
            {submission?.success && <Text role="status" size="sm">Thank you. Your introduction request was sent.</Text>}
          </Stack>
        </form>
      </Modal>
    </>
  );
}
