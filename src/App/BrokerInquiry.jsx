import { useRef, useState } from 'react';
import { Button, Checkbox, Modal, Paper, Stack, Text, Textarea, TextInput, Title, UnstyledButton } from '@mantine/core';
import { inquiryLimits, sendBrokerInquiry, validateInquiry } from './inquiry.js';
import styles from './BrokerInquiry.module.css';

export default function BrokerInquiry({ className }) {
  const [opened, setOpened] = useState(false);
  const [messageOpened, setMessageOpened] = useState(false);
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
    if (!data.has('consent')) fieldErrors.consent = 'Consent is required for an introduction.';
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
        setMessageOpened(false);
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
    return {
      name,
      maxLength: inquiryLimits[name],
      error: errors[name],
      readOnly: sending,
      size: 'md',
      classNames: { root: styles.field, label: styles.fieldLabel, input: styles.fieldInput, error: styles.fieldError },
    };
  }

  function clearError(event) {
    const { name } = event.target;
    setErrors((current) => ({ ...current, [name]: undefined }));
    setSubmission(null);
  }

  function close() {
    if (inProgress.current) return;
    setOpened(false);
    setMessageOpened(false);
    setErrors({});
    setSubmission(null);
  }

  return (
    <>
      <Paper component="section" aria-labelledby="broker-heading" radius="md" className={[styles.card, className].filter(Boolean).join(' ')}>
        <div className={styles.copy}>
          <Text className={styles.eyebrow}>Your next step</Text>
          <Title order={2} id="broker-heading">Explore your financing options</Title>
          <Text>Connect with The Shores’ mortgage broker to discuss financing a lot.</Text>
        </div>
        <Button radius={999} size="md" onClick={() => setOpened(true)}>Connect with a broker</Button>
      </Paper>
      <Modal
        opened={opened}
        onClose={close}
        title="Let’s talk financing"
        centered
        size="34rem"
        padding="lg"
        radius="lg"
        closeOnClickOutside={!sending}
        closeOnEscape={!sending}
        closeButtonProps={{ 'aria-label': 'Close broker request', disabled: sending }}
      >
        <form onSubmit={submit} onChange={clearError} noValidate aria-label="Mortgage broker introduction" aria-describedby="broker-description" aria-busy={sending}>
          <Stack gap="md">
            <Text id="broker-description" size="sm" className={styles.intro}>Request an introduction to The Shores’ mortgage broker.</Text>
            <Stack gap="md">
              <TextInput {...fieldProps('name')} label="Name" autoComplete="name" data-autofocus required />
              <TextInput {...fieldProps('email')} label="Email" type="email" autoComplete="email" required />
              <TextInput {...fieldProps('phone')} label="Phone (optional)" type="tel" autoComplete="tel" />
            </Stack>
            <div>
              <UnstyledButton
                type="button"
                className={styles.messageToggle}
                aria-expanded={messageOpened}
                aria-controls="broker-message"
                onClick={() => setMessageOpened((current) => !current)}
              >
                {messageOpened ? 'Hide message' : 'Add a message (optional)'}
                <span aria-hidden="true">{messageOpened ? '−' : '+'}</span>
              </UnstyledButton>
              <div id="broker-message" hidden={!messageOpened}>
                <Textarea {...fieldProps('message')} label="Message (optional)" rows={3} />
              </div>
            </div>
            <Stack gap="md" className={styles.formFooter}>
              <Checkbox
                name="consent"
                label="I agree that The Shores may share my contact details and message with its mortgage broker to respond to this request."
                error={errors.consent}
                disabled={sending}
                required
                classNames={{ label: styles.consentLabel, error: styles.fieldError }}
              />
              <Button type="submit" radius={999} size="md" loading={sending} className={styles.submit}>Request an introduction</Button>
              {submission?.error && <Text role="alert" size="sm" c="red.8">{submission.error}</Text>}
              {submission?.success && <Text role="status" size="sm">Thank you. Your introduction request was sent.</Text>}
            </Stack>
          </Stack>
        </form>
      </Modal>
    </>
  );
}
