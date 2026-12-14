package com.atlas.auth.config.security.oauth2;

import com.atlas.auth.service.QrAuthService;
import com.atlas.auth.service.UserService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.authentication.AccountStatusUserDetailsChecker;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2ErrorCodes;
import org.springframework.security.oauth2.server.authorization.authentication.OAuth2AuthorizationCodeRequestAuthenticationToken;
import org.springframework.security.oauth2.server.authorization.web.authentication.OAuth2AuthorizationCodeRequestAuthenticationConverter;
import org.springframework.security.web.authentication.AuthenticationConverter;
import org.springframework.util.StringUtils;

import java.util.HashMap;

@RequiredArgsConstructor
final class QrAuthorizationRequestConverter implements AuthenticationConverter {

    private final QrAuthService qrAuthService;
    private final UserService userService;
    private final OAuth2AuthorizationCodeRequestAuthenticationConverter delegate =
            new OAuth2AuthorizationCodeRequestAuthenticationConverter();

    @Override
    public Authentication convert(HttpServletRequest request) {
        String[] scenes = request.getParameterValues("scene_id");
        if (scenes == null) {
            return null;
        }
        if (scenes.length != 1 || !StringUtils.hasText(scenes[0])
                || !(delegate.convert(request) instanceof OAuth2AuthorizationCodeRequestAuthenticationToken token)) {
            throw new OAuth2AuthenticationException(OAuth2ErrorCodes.INVALID_REQUEST);
        }

        var scene = qrAuthService.verifyAndConsumeScene(scenes[0], token);
        UserDetails user = userService.loadUserByUserId(scene.userId());
        try {
            new AccountStatusUserDetailsChecker().check(user);
        } catch (AuthenticationException ex) {
            throw new OAuth2AuthenticationException(OAuth2ErrorCodes.ACCESS_DENIED);
        }
        var principal = UsernamePasswordAuthenticationToken.authenticated(user, null, user.getAuthorities());
        principal.eraseCredentials();
        if (scene.assurance() != null && scene.userId().equals(scene.assurance().userId())) {
            principal.setDetails(scene);
        }

        // 仅替换本次授权请求的身份，交给标准 Provider 校验并签发授权码。
        var parameters = new HashMap<>(token.getAdditionalParameters());
        parameters.remove("scene_id");
        return new OAuth2AuthorizationCodeRequestAuthenticationToken(token.getAuthorizationUri(), token.getClientId(),
                principal, token.getRedirectUri(), token.getState(), token.getScopes(), parameters);
    }
}
