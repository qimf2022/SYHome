package com.shiyu.backend.dto;

import lombok.Data;

import javax.validation.constraints.NotBlank;

/**
 * 登录请求参数。
 */
@Data
public class LoginRequest {

    /**
     * 小程序端 `wx.login` 获取的临时 code。
     */
    @NotBlank(message = "code 不能为空")
    private String code;
}
