package com.shiyu.backend.controller;

import com.shiyu.backend.annotation.NoAuth;
import com.shiyu.backend.common.ApiResponse;
import com.shiyu.backend.dto.LoginRequest;
import com.shiyu.backend.dto.LoginResponse;
import com.shiyu.backend.security.JwtUtil;
import com.shiyu.backend.service.MockUserDomainService;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 认证相关接口。
 */
@RestController
@RequestMapping("/api/v1/auth")
@NoAuth
public class AuthController {

    private final JwtUtil jwtUtil;
    private final MockUserDomainService mockUserDomainService;


    /**
     * 注入鉴权与用户服务。
     *
     * @param jwtUtil               JWT 工具类
     * @param mockUserDomainService 用户域服务
     */
    public AuthController(JwtUtil jwtUtil, MockUserDomainService mockUserDomainService) {
        this.jwtUtil = jwtUtil;
        this.mockUserDomainService = mockUserDomainService;
    }


    /**
     * 小程序登录（当前为联调阶段 mock 实现）。
     *
     * @param request 登录请求
     * @return 登录响应（含用户 ID 与 token）
     */
    @PostMapping("/login")
    public ApiResponse<LoginResponse> login(@Validated @RequestBody LoginRequest request) {
        Long mockUserId = Math.abs((long) request.getCode().hashCode());
        mockUserDomainService.onLogin(mockUserId);
        String token = jwtUtil.generateToken(mockUserId);
        return ApiResponse.success(new LoginResponse(mockUserId, token));
    }

}
