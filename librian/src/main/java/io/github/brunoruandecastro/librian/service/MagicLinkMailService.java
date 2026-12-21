package io.github.brunoruandecastro.librian.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import jakarta.mail.internet.MimeMessage;

@Service
public class MagicLinkMailService {

    private static final Logger log = LoggerFactory.getLogger(MagicLinkMailService.class);

    private final JavaMailSender mailSender;

    @Value("${app.mail.enabled:false}")
    private boolean mailEnabled;

    @Value("${app.mail.from:}")
    private String mailFrom;

    @Value("${librian.magic-link.expose-in-response:false}")
    private boolean exposeInResponse;

    public MagicLinkMailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    public void sendMagicLink(String email, String magicLinkUrl) {
        sendEmail(email, "Seu acesso ao Librian", buildBody(magicLinkUrl), magicLinkUrl, "magic link");
    }

    public void sendPasswordReset(String email, String resetUrl) {
        sendEmail(email, "Redefinição de senha — Librian", buildResetBody(resetUrl), resetUrl, "password reset");
    }

    private void sendEmail(String email, String subject, String htmlBody, String url, String kind) {
        if (!mailEnabled) {
            log.info("Mail disabled. {} link for {}: {}", kind, email, url);
            return;
        }

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, "UTF-8");
            helper.setFrom(mailFrom);
            helper.setTo(email);
            helper.setSubject(subject);
            helper.setText(htmlBody, true);
            mailSender.send(message);
            log.info("{} email sent to {}", kind, email);
        } catch (Exception e) {
            log.error("Failed to send {} email to {}", kind, email, e);
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Não foi possível enviar o email. Tente novamente em instantes.");
        }
    }

    public boolean isExposeInResponse() {
        return exposeInResponse;
    }

    private String buildResetBody(String resetUrl) {
        return """
                <div style="font-family: Georgia, serif; line-height: 1.6; color: #1a1208;">
                  <h2 style="margin-bottom: 8px;">Librian</h2>
                  <p>Recebemos um pedido para redefinir a senha da sua conta:</p>
                  <p style="margin: 24px 0;">
                    <a href="%s" style="background:#d4a574;color:#1a1208;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:700;">
                      Redefinir senha
                    </a>
                  </p>
                  <p style="font-size: 13px; color: #666;">Ou copie e cole no navegador:<br>%s</p>
                  <p style="font-size: 13px; color: #666;">Se você não solicitou, ignore este email — sua senha atual permanece inalterada.</p>
                </div>
                """.formatted(resetUrl, resetUrl);
    }

    private String buildBody(String magicLinkUrl) {
        return """
                <div style="font-family: Georgia, serif; line-height: 1.6; color: #1a1208;">
                  <h2 style="margin-bottom: 8px;">Librian</h2>
                  <p>Use o link abaixo para confirmar seu email e entrar na sua biblioteca:</p>
                  <p style="margin: 24px 0;">
                    <a href="%s" style="background:#d4a574;color:#1a1208;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:700;">
                      Abrir magic link
                    </a>
                  </p>
                  <p style="font-size: 13px; color: #666;">Ou copie e cole no navegador:<br>%s</p>
                  <p style="font-size: 13px; color: #666;">O link expira em breve. Se você não solicitou, ignore este email.</p>
                </div>
                """.formatted(magicLinkUrl, magicLinkUrl);
    }
}
