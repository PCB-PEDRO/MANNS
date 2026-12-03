package com.manns.api.repository;

import com.manns.api.model.MultaBiblioteca;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MultaBibliotecaRepository extends JpaRepository<MultaBiblioteca, UUID> {
}
