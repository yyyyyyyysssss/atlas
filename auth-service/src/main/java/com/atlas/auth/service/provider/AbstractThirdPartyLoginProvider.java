package com.atlas.auth.service.provider;

import com.atlas.auth.domain.dto.AuthAssuranceContext;

import com.atlas.auth.config.exception.AuthServiceException;
import com.atlas.auth.domain.dto.ThirdPartyAuthRequestContext;
import com.atlas.auth.domain.dto.ThirdPartyLoginDTO;
import com.atlas.auth.domain.dto.ThirdPartyStateContext;
import com.atlas.auth.domain.dto.ThirdPartyUserIdentity;
import com.atlas.auth.domain.vo.ThirdPartyCallbackVO;
import com.atlas.auth.event.AuditLogEvent;
import com.atlas.auth.service.LoginService;
import com.atlas.auth.service.SsoProviderService;
import com.atlas.auth.service.ThirdPartyStateService;
import com.atlas.auth.service.UserService;
import com.atlas.auth.service.provider.ThirdPartyLoginProvider;
import com.atlas.common.security.enums.ClientType;
import com.atlas.common.security.model.TokenResponse;
import jakarta.annotation.Resource;
import org.springframework.context.ApplicationEventPublisher;

/**
 * @Description
 * @Author ys
 * @Date 2026/5/15 16:07
 */
public abstract class AbstractThirdPartyLoginProvider implements ThirdPartyLoginProvider {

    @Resource
    private LoginService loginService;

    @Resource
    private UserService userService;

    @Resource
    protected SsoProviderService ssoProviderService;

    @Resource
    protected ThirdPartyStateService thirdPartyStateService;

    @Resource
    private ApplicationEventPublisher eventPublisher;

    protected final String generateState(ThirdPartyAuthRequestContext requestContext) {
        String state = requestContext.state();
        if(state != null && !state.isEmpty()){
            thirdPartyStateService.peekContext(state);
            return state;
        }
        return thirdPartyStateService.generateState(getProviderName(),requestContext,protocol());
    }

    protected final ThirdPartyStateContext validateState(String state) {
        return thirdPartyStateService.validateState(state,getProviderName());
    }

    protected ThirdPartyCallbackVO dispatchFederatedIdentity(ThirdPartyUserIdentity thirdPartyUserIdentity){

        return dispatchFederatedIdentity(thirdPartyUserIdentity, null);
    }
    protected ThirdPartyCallbackVO dispatchFederatedIdentity(ThirdPartyUserIdentity thirdPartyUserIdentity, ThirdPartyStateContext stateContext){
        return dispatchFederatedIdentity(thirdPartyUserIdentity, stateContext, null);
    }

    protected ThirdPartyCallbackVO dispatchFederatedIdentity(ThirdPartyUserIdentity thirdPartyUserIdentity,
                                                            ThirdPartyStateContext stateContext,
                                                            AuthAssuranceContext assurance) {
        // 没上下文一律视为正常的、无状态登录流
        if (stateContext == null) {
            return doLogin(thirdPartyUserIdentity, null, assurance);
        }
        return switch (stateContext.getAction()) {
            case BIND -> doBind(thirdPartyUserIdentity, stateContext);
            default -> doLogin(thirdPartyUserIdentity, stateContext, assurance);
        };
    }

    private ThirdPartyCallbackVO doLogin(ThirdPartyUserIdentity thirdPartyUserIdentity,
                                         ThirdPartyStateContext stateContext, AuthAssuranceContext assurance) {
        String provider = thirdPartyUserIdentity.getProvider();
        Long userId = userService.ensureUserByProvider(provider, thirdPartyUserIdentity);
        ThirdPartyLoginDTO thirdPartyLoginDTO = new ThirdPartyLoginDTO(ClientType.WEB, userId);
        TokenResponse tokenResponse = loginService.loginThirdParty(thirdPartyLoginDTO, assurance);
        String targetUrl = (stateContext != null) ? stateContext.getTargetUrl() : null;
        return ThirdPartyCallbackVO.loginSuccess(tokenResponse, targetUrl);
    }

    private ThirdPartyCallbackVO doBind(ThirdPartyUserIdentity thirdPartyUserIdentity, ThirdPartyStateContext stateContext){
        Long currentUserId = stateContext.getUserId();
        if (currentUserId == null) {
            throw new AuthServiceException("账号关联失败：未获取到当前账户登录凭证");
        }
        String provider = thirdPartyUserIdentity.getProvider();
        userService.bindThirdPartyProvider(provider,currentUserId, thirdPartyUserIdentity);

        // 绑定成功后，发布审计日志事件
        eventPublisher.publishEvent(new AuditLogEvent(currentUserId, "绑定三方账号", "user-provider"));

        return ThirdPartyCallbackVO.bindSuccess(stateContext.getTargetUrl());
    }

}
