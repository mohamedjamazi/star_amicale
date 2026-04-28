package com.star.staramicale.service;

import com.star.staramicale.entity.Event;
import com.star.staramicale.entity.Registration;
import com.star.staramicale.entity.User;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

@Service
public class RegistrationEmailService {
    private static final Logger LOGGER = LoggerFactory.getLogger(RegistrationEmailService.class);
    private static final DateTimeFormatter DATE_FORMATTER =
            DateTimeFormatter.ofPattern("dd MMMM yyyy", Locale.FRENCH);
    private static final DateTimeFormatter DATE_TIME_FORMATTER =
            DateTimeFormatter.ofPattern("dd MMMM yyyy 'a' HH:mm", Locale.FRENCH);
    private static final String LOGO_CONTENT_ID = "star-logo";

    private final JavaMailSender mailSender;
    private final String mailFrom;

    public RegistrationEmailService(
            JavaMailSender mailSender,
            @Value("${app.mail.from:}") String mailFrom
    ) {
        this.mailSender = mailSender;
        this.mailFrom = mailFrom == null ? "" : mailFrom.trim();
    }

    public void sendRegistrationConfirmation(User user, Event event, Registration registration) {
        if (user.getEmail() == null || user.getEmail().isBlank()) {
            LOGGER.warn("Email de confirmation ignore: utilisateur {} sans email", user.getId());
            return;
        }

        if (mailFrom.isBlank()) {
            LOGGER.warn("Email de confirmation ignore: app.mail.from n'est pas configure");
            return;
        }

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(mailFrom);
            helper.setTo(user.getEmail());
            helper.setSubject("Votre demande d'inscription a ete acceptee - " + event.getName());

            Path logoPath = resolveLogoPath();
            helper.setText(buildHtmlBody(user, event, registration, logoPath != null), true);

            if (logoPath != null) {
                helper.addInline(LOGO_CONTENT_ID, new FileSystemResource(logoPath));
            }

            mailSender.send(message);
        } catch (MailException | MessagingException exception) {
            LOGGER.error("Impossible d'envoyer l'email de confirmation pour l'inscription a l'evenement {}", event.getId(), exception);
        }
    }

    private String buildHtmlBody(User user, Event event, Registration registration, boolean hasLogo) {
        String logoMarkup = hasLogo
                ? "<img src=\"cid:" + LOGO_CONTENT_ID + "\" alt=\"STAR\" style=\"width:160px;max-width:100%;display:block;margin:0 auto 18px auto;\">"
                : "<div style=\"font-size:30px;font-weight:800;letter-spacing:1px;color:#0f5b44;text-align:center;margin-bottom:18px;\">STAR</div>";

        String description = event.getDescription() == null || event.getDescription().isBlank()
                ? "Aucune description supplementaire n'est disponible pour cet evenement."
                : event.getDescription().trim();
        String paymentDetails = formatPaymentDetails(registration);

        return """
                <!DOCTYPE html>
                <html lang="fr">
                <body style="margin:0;padding:24px;background:#f4f7f5;font-family:Arial,sans-serif;color:#1f2d2a;">
                  <table role="presentation" style="width:100%%;border-collapse:collapse;">
                    <tr>
                      <td align="center">
                        <table role="presentation" style="width:100%%;max-width:680px;border-collapse:collapse;background:#ffffff;border-radius:22px;overflow:hidden;box-shadow:0 20px 45px rgba(15,91,68,0.10);">
                          <tr>
                            <td style="padding:32px 32px 22px 32px;background:linear-gradient(135deg,#0f5b44 0%%,#1f7a5e 100%%);color:#ffffff;">
                              %s
                              <div style="display:inline-block;padding:7px 14px;border-radius:999px;background:rgba(255,255,255,0.14);font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;">
                                Demande acceptee
                              </div>
                              <h1 style="margin:18px 0 10px 0;font-size:28px;line-height:1.2;">Bonjour %s,</h1>
                              <p style="margin:0;font-size:15px;line-height:1.7;color:rgba(255,255,255,0.92);">
                                Votre demande d'inscription a l'evenement <strong>%s</strong> a ete acceptee.
                              </p>
                            </td>
                          </tr>

                          <tr>
                            <td style="padding:28px 32px 12px 32px;">
                              <table role="presentation" style="width:100%%;border-collapse:separate;border-spacing:0 12px;">
                                <tr>
                                  <td style="padding:16px 18px;border-radius:16px;background:#f3f8f6;">
                                    <div style="font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#6a7d76;">Evenement</div>
                                    <div style="margin-top:6px;font-size:20px;font-weight:800;color:#163c2f;">%s</div>
                                  </td>
                                </tr>
                              </table>

                              <table role="presentation" style="width:100%%;border-collapse:collapse;margin-top:8px;">
                                <tr>
                                  <td style="width:50%%;padding:0 8px 12px 0;vertical-align:top;">
                                    <div style="padding:18px;border-radius:18px;background:#f8fbfa;border:1px solid rgba(15,91,68,0.08);">
                                      <div style="font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#6a7d76;">Date debut</div>
                                      <div style="margin-top:8px;font-size:15px;font-weight:700;color:#163c2f;">%s</div>
                                    </div>
                                  </td>
                                  <td style="width:50%%;padding:0 0 12px 8px;vertical-align:top;">
                                    <div style="padding:18px;border-radius:18px;background:#f8fbfa;border:1px solid rgba(15,91,68,0.08);">
                                      <div style="font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#6a7d76;">Date fin</div>
                                      <div style="margin-top:8px;font-size:15px;font-weight:700;color:#163c2f;">%s</div>
                                    </div>
                                  </td>
                                </tr>
                                <tr>
                                  <td style="width:50%%;padding:0 8px 12px 0;vertical-align:top;">
                                    <div style="padding:18px;border-radius:18px;background:#f8fbfa;border:1px solid rgba(15,91,68,0.08);">
                                      <div style="font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#6a7d76;">Prix</div>
                                      <div style="margin-top:8px;font-size:15px;font-weight:700;color:#163c2f;">%s</div>
                                    </div>
                                  </td>
                                  <td style="width:50%%;padding:0 0 12px 8px;vertical-align:top;">
                                    <div style="padding:18px;border-radius:18px;background:#f8fbfa;border:1px solid rgba(15,91,68,0.08);">
                                      <div style="font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#6a7d76;">Participant</div>
                                      <div style="margin-top:8px;font-size:15px;font-weight:700;color:#163c2f;">%s</div>
                                    </div>
                                  </td>
                                </tr>
                                <tr>
                                  <td style="width:50%%;padding:0 8px 12px 0;vertical-align:top;">
                                    <div style="padding:18px;border-radius:18px;background:#f8fbfa;border:1px solid rgba(15,91,68,0.08);">
                                      <div style="font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#6a7d76;">Paiement</div>
                                      <div style="margin-top:8px;font-size:15px;font-weight:700;color:#163c2f;">%s</div>
                                    </div>
                                  </td>
                                  <td style="width:50%%;padding:0 0 12px 8px;vertical-align:top;">
                                    <div style="padding:18px;border-radius:18px;background:#f8fbfa;border:1px solid rgba(15,91,68,0.08);">
                                      <div style="font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#6a7d76;">Date de validation</div>
                                      <div style="margin-top:8px;font-size:15px;font-weight:700;color:#163c2f;">%s</div>
                                    </div>
                                  </td>
                                </tr>
                              </table>

                              <div style="margin-top:12px;padding:22px;border-radius:20px;background:#ffffff;border:1px solid rgba(15,91,68,0.10);box-shadow:inset 0 1px 0 rgba(15,91,68,0.03);">
                                <div style="font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#0f5b44;margin-bottom:10px;">Description</div>
                                <p style="margin:0;font-size:14px;line-height:1.8;color:#4c625a;">%s</p>
                              </div>

                              <div style="margin-top:20px;padding:18px 20px;border-radius:18px;background:rgba(15,91,68,0.06);color:#355348;font-size:14px;line-height:1.8;">
                                Merci de conserver cet email comme preuve d'acceptation. Vous y trouverez le mode de paiement choisi ainsi que les informations principales de votre evenement.
                              </div>
                            </td>
                          </tr>

                          <tr>
                            <td style="padding:0 32px 28px 32px;">
                              <div style="padding-top:18px;border-top:1px solid rgba(15,91,68,0.10);font-size:12px;line-height:1.8;color:#6f827a;text-align:center;">
                                Equipe Star Amicale<br>
                                Email automatique d'acceptation d'inscription
                              </div>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                  </table>
                </body>
                </html>
                """.formatted(
                logoMarkup,
                escapeHtml(user.getMatricule()),
                escapeHtml(event.getName()),
                escapeHtml(event.getName()),
                escapeHtml(formatDate(event.getStartDate())),
                escapeHtml(formatDate(event.getEndDate())),
                escapeHtml(formatPrice(event.getPrice())),
                escapeHtml(user.getEmail()),
                escapeHtml(paymentDetails),
                escapeHtml(formatDateTime(registration.getRegisteredAt())),
                escapeHtml(description).replace("\n", "<br>")
        );
    }

    private Path resolveLogoPath() {
        List<Path> candidates = List.of(
                Paths.get("src", "main", "resources", "mail", "star.png"),
                Paths.get("..", "StarAmicaleFront", "src", "star.png"),
                Paths.get("..", "StarAmicaleFront", "public", "star.png")
        );

        for (Path candidate : candidates) {
            Path absolutePath = candidate.toAbsolutePath().normalize();
            if (Files.exists(absolutePath)) {
                return absolutePath;
            }
        }

        LOGGER.warn("Logo STAR introuvable pour l'email de confirmation");
        return null;
    }

    private String formatDate(LocalDate value) {
        return value == null ? "-" : value.format(DATE_FORMATTER);
    }

    private String formatPrice(BigDecimal value) {
        if (value == null || BigDecimal.ZERO.compareTo(value) == 0) {
            return "Gratuit";
        }

        return value.stripTrailingZeros().toPlainString() + " DT";
    }

    private String formatDateTime(LocalDateTime value) {
        return value == null ? "-" : value.format(DATE_TIME_FORMATTER);
    }

    private String formatPaymentDetails(Registration registration) {
        if (registration == null || registration.getPaymentMethod() == null || registration.getPaymentMethod().isBlank()) {
            return "Non precise";
        }

        if ("ECHEANCE".equalsIgnoreCase(registration.getPaymentMethod()) && registration.getInstallmentMonths() != null) {
            String details = "Echeance sur " + registration.getInstallmentMonths() + " mois";
            if (registration.getEvent() != null && registration.getEvent().getInstallmentAmount() != null) {
                details += " (" + formatPrice(registration.getEvent().getInstallmentAmount()) + " par echeance)";
            }
            return details;
        }

        return "Comptant";
    }

    private String escapeHtml(String value) {
        if (value == null) {
            return "";
        }

        return value
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }
}

