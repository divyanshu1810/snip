package com.urlshortener.read.repository;

import com.urlshortener.read.entity.Url;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UrlRepository extends JpaRepository<Url, Long> {

    Optional<Url> findByShortCodeAndDeletedFalse(String shortCode);
}
