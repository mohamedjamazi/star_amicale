package com.star.staramicale.service;

import com.star.staramicale.entity.User;
import com.star.staramicale.entity.UserPermission;
import com.star.staramicale.entity.UserRole;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.util.Set;
import java.util.stream.Collectors;

@Service
public class UserAccountEmailService {
    private static final Logger LOGGER = LoggerFactory.getLogger(UserAccountEmailService.class);

    private final JavaMailSender mailSender;
    private final String mailFrom;
    private final String loginUrl;

    public UserAccountEmailService(
            JavaMailSender mailSender,
            @Value("${app.mail.from:}") String mailFrom,
            @Value("${app.frontend.login-url:http://localhost:4200/login}") String loginUrl
    ) {
        this.mailSender = mailSender;
        this.mailFrom = mailFrom == null ? "" : mailFrom.trim();
        this.loginUrl = loginUrl == null ? "http://localhost:4200/login" : loginUrl.trim();
    }

    public void sendAccountCreatedEmail(User user, String rawPassword) {
        if (user.getEmail() == null || user.getEmail().isBlank()) {
            LOGGER.warn("Email de creation ignore: utilisateur {} sans email", user.getId());
            return;
        }

        if (mailFrom.isBlank()) {
            LOGGER.warn("Email de creation ignore: app.mail.from n'est pas configure");
            return;
        }

        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(mailFrom);
        message.setTo(user.getEmail());
        message.setSubject("Bienvenue sur Star Amicale - Vos coordonnees de compte");
        message.setText(buildMessageBody(user, rawPassword));

        try {
            mailSender.send(message);
        } catch (MailException exception) {
            LOGGER.error("Impossible d'envoyer l'email de creation pour l'utilisateur {}", user.getId(), exception);
        }
    }

    private String buildMessageBody(User user, String rawPassword) {
        return "Bonjour " + user.getMatricule() + ",\n\n"
                + "Un compte Star Amicale a ete cree pour vous.\n\n"
                + "Coordonnees du compte :\n"
                + "- Matricule : " + user.getMatricule() + "\n"
                + "- Email : " + user.getEmail() + "\n"
                + "- Mot de passe : " + rawPassword + "\n"
                + "- Role : " + formatRole(user.getRole()) + "\n"
                + "- Permissions : " + formatPermissions(user.getUserPermissions()) + "\n\n"
                + "Lien de connexion :\n"
                + loginUrl + "\n\n"
                + "Pour des raisons de securite, nous vous conseillons de changer votre mot de passe apres votre premiere connexion.\n\n"
                + "Equipe Star Amicale";
    }

    private String formatRole(UserRole role) {
        if (role == null) {
            return "-";
        }

        return switch (role) {
            case MEMBRE_AMICALE -> "Membre amicale";
            case ADHERENT -> "Adherent";
            case ADMIN -> "Admin";
            case SUPERADMIN -> "Super admin";
        };
    }

    private String formatPermissions(Set<UserPermission> permissions) {
        if (permissions == null || permissions.isEmpty()) {
            return "Aucune";
        }

        return permissions.stream()
                .map(permission -> switch (permission) {
                    case MANAGE_EVENTS -> "Gestion des evenements";
                    case MANAGE_SURVEYS -> "Gestion des sondages";
                })
                .collect(Collectors.joining(", "));
    }
}

