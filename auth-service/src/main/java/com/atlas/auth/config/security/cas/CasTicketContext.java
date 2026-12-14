package com.atlas.auth.config.security.cas;

import com.atlas.auth.domain.dto.AuthAssuranceContext;

import com.fasterxml.jackson.annotation.JsonTypeInfo;

import java.util.List;


@JsonTypeInfo(
        use = JsonTypeInfo.Id.CLASS,
        property = "@class"
)
public record CasTicketContext(
        Long userId,

        List<String> proxies,
        AuthAssuranceContext assurance
) {
}
