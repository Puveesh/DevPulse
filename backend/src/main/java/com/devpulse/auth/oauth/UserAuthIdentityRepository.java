package com.devpulse.auth.oauth;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserAuthIdentityRepository extends JpaRepository<UserAuthIdentity, UUID> {
    Optional<UserAuthIdentity> findByProviderAndProviderSubject(String provider, String providerSubject);
    Optional<UserAuthIdentity> findByUserIdAndProvider(UUID userId, String provider);
    boolean existsByProviderAndProviderSubject(String provider, String providerSubject);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("DELETE FROM UserAuthIdentity i WHERE i.user.id = :userId AND i.provider = :provider")
    void deleteByUserIdAndProvider(@Param("userId") UUID userId, @Param("provider") String provider);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("DELETE FROM UserAuthIdentity i WHERE i.user.id = :userId")
    void deleteByUserId(@Param("userId") UUID userId);
}
