package com.atlas.auth.controller;

import com.atlas.auth.domain.dto.IdentityProviderUpdateDTO;
import com.atlas.auth.domain.dto.SsoSettings;
import com.atlas.auth.domain.vo.IdentityProviderVO;
import com.atlas.auth.service.IdentityProviderService;
import com.atlas.common.core.response.Result;
import com.atlas.common.core.response.ResultGenerator;
import com.atlas.common.security.model.SecurityUser;
import com.fasterxml.jackson.databind.JsonNode;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/identity-providers")
@RequiredArgsConstructor
public class IdentityProviderController {

    private final IdentityProviderService service;

    @GetMapping
    public Result<List<IdentityProviderVO>> list() {
        return ResultGenerator.ok(service.list());
    }

    @GetMapping("/{provider}/protocols/{protocol}")
    public ResponseEntity<Result<SsoSettings>> getProtocol(@PathVariable("provider") String provider,
                                                            @PathVariable("protocol") String protocol) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(ResultGenerator.ok(service.getProtocol(provider, protocol)));
    }

    @PatchMapping("/{provider}/protocols/{protocol}")
    public ResponseEntity<Result<SsoSettings>> saveProtocol(@PathVariable("provider") String provider,
                                                             @PathVariable("protocol") String protocol,
                                                             @RequestBody JsonNode body,
                                                             @AuthenticationPrincipal SecurityUser user) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(ResultGenerator.ok(service.saveProtocol(provider, protocol, body, user.getId())));
    }

    @PatchMapping("/{provider}")
    public Result<IdentityProviderVO> update(@PathVariable("provider") String provider,
                                             @RequestBody @Validated IdentityProviderUpdateDTO dto,
                                             @AuthenticationPrincipal SecurityUser user) {
        return ResultGenerator.ok(service.update(provider, dto, user.getId()));
    }
}
