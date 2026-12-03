package com.manns.api.config;

import com.manns.api.repository.UsuarioRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class SeedPasswordInitializer implements CommandLineRunner {

    private static final String SEED_EMAIL = "pedro@ufal.br";
    private static final String TEMP_HASH = "hash_dev_temporario";

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;

    public SeedPasswordInitializer(
        UsuarioRepository usuarioRepository,
        PasswordEncoder passwordEncoder
    ) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        usuarioRepository.findByEmail(SEED_EMAIL).ifPresent(usuario -> {
            String currentHash = usuario.getSenhaHash();
            boolean needsNormalization = currentHash == null
                || currentHash.equals(TEMP_HASH)
                || (!currentHash.startsWith("$2a$")
                    && !currentHash.startsWith("$2b$")
                    && !currentHash.startsWith("$2y$"));

            if (needsNormalization) {
                usuario.setSenhaHash(passwordEncoder.encode("123456"));
                usuarioRepository.save(usuario);
            }
        });
    }
}
