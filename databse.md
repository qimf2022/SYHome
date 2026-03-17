# 诗语家居数据库设计（V3）

## 1. 版本说明
- **版本**：V3
- **适用阶段**：小程序前端开发完成后、后端接口联调前
- **适用场景**：CloudBase MySQL / 标准 MySQL 电商业务建模
- **设计依据**：`prd.md`、`design.md`、`workLog.md`
- **目标**：在 V2 基础上补齐专题运营、筛选检索、库存锁定、物流轨迹、售后结果、推荐运营等真实联调所需模型

## 2. 设计目标与落地约束

### 2.1 设计目标
1. 支持完整交易闭环：浏览、搜索、加购、下单、支付、发货、签收、售后。
2. 支持家纺商品复杂规格：尺寸、颜色、材质、款式、套件组成。
3. 支持专题运营、推荐位、搭配推荐、老客复购等营销能力。
4. 支持用户资产：优惠券、积分、储值卡/礼品卡。
5. 支持关键业务快照与日志追溯，便于订单、支付、售后、库存排障。

### 2.2 CloudBase MySQL 落地约束
- 若落地到 **CloudBase Relational Database**，**每张表均建议固定包含**：
  - `_openid VARCHAR(64) DEFAULT '' NOT NULL`
- 所有主业务表统一建议包含：
  - `id BIGINT PRIMARY KEY`
  - `created_at DATETIME NOT NULL`
  - `updated_at DATETIME NOT NULL`
- 高频关系表、配置表建议包含：
  - `status TINYINT`
  - `deleted TINYINT DEFAULT 0`
- 金额字段统一使用 `DECIMAL(10,2)`。
- 数量字段统一使用 `INT`。
- 时间字段统一使用 `DATETIME`。
- 明细快照字段优先使用 `JSON`，避免商品改价、改图、改规格影响历史订单。

### 2.3 建模原则
- **SPU/SKU 分离**：SPU 表达商品主体，SKU 表达可售规格组合。
- **筛选与展示分离**：详情属性用于展示，筛选属性用于列表筛选。
- **订单全链路留痕**：订单、支付、库存、物流、售后全部有日志或流水。
- **运营内容独立建模**：Banner、专题、推荐位独立设计，不混入商品主表。
- **状态机可追踪**：订单状态、物流状态、售后状态既有当前值，也有日志表记录。

---

## 3. 业务域总览

| 业务域 | 核心表 |
| --- | --- |
| 用户与会员 | `users`、`user_addresses`、`user_favorites`、`user_footprints`、`search_histories`、`user_points_accounts`、`user_points_logs`、`stored_value_cards`、`stored_value_logs` |
| 商品与筛选 | `categories`、`products`、`product_media`、`product_detail_attrs`、`product_spec_groups`、`product_spec_values`、`product_skus`、`sku_spec_relations`、`filter_attributes`、`category_filter_attributes`、`product_filter_values` |
| 内容与运营 | `banners`、`topics`、`topic_products`、`recommend_positions`、`recommend_items`、`product_relations`、`search_hot_keywords`、`search_suggest_keywords` |
| 交易 | `cart_items`、`orders`、`order_items`、`payment_records`、`stock_reservations`、`inventory_logs`、`shipments`、`shipment_tracks`、`order_logs` |
| 售后 | `after_sale_orders`、`after_sale_return_shipments`、`after_sale_logs` |
| 会员与营销 | `coupons`、`coupon_scope_relations`、`user_coupons` |
| 后台与权限 | `admin_users`、`admin_roles`、`admin_user_roles`、`operation_logs` |

---

## 4. 用户与会员域

### 4.1 `users`（用户基础表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| openid | VARCHAR(64) | Y | 微信 OpenID，唯一索引 |
| unionid | VARCHAR(64) | N | 微信 UnionID |
| nickname | VARCHAR(64) | N | 昵称，默认 `诗语访客` |
| avatar_url | VARCHAR(255) | N | 头像 URL |
| phone_cipher | VARCHAR(255) | N | 加密手机号 |
| phone_mask | VARCHAR(20) | N | 脱敏手机号 |
| gender | TINYINT | N | 0 未知，1 男，2 女 |
| member_level_code | VARCHAR(30) | N | 会员等级编码，如 `silver` |
| status | TINYINT | Y | 1 正常，0 禁用 |
| register_source | VARCHAR(30) | Y | 注册来源，如 `wx_miniapp` |
| last_login_at | DATETIME | N | 最后登录时间 |
| last_active_at | DATETIME | N | 最后活跃时间 |
| created_at | DATETIME | Y | 创建时间 |
| updated_at | DATETIME | Y | 更新时间 |

### 4.2 `user_addresses`（用户收货地址表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| user_id | BIGINT | Y | 用户 ID |
| consignee | VARCHAR(50) | Y | 收件人 |
| phone_cipher | VARCHAR(255) | Y | 加密手机号 |
| phone_mask | VARCHAR(20) | Y | 脱敏手机号 |
| province | VARCHAR(50) | Y | 省 |
| city | VARCHAR(50) | Y | 市 |
| district | VARCHAR(50) | Y | 区 |
| street | VARCHAR(50) | N | 街道 |
| detail_address | VARCHAR(200) | Y | 详细地址 |
| postal_code | VARCHAR(20) | N | 邮编 |
| tag | VARCHAR(20) | N | 家/公司/学校 |
| longitude | DECIMAL(10,6) | N | 经度 |
| latitude | DECIMAL(10,6) | N | 纬度 |
| is_default | TINYINT | Y | 1 默认，0 非默认 |
| deleted | TINYINT | Y | 0 未删，1 已删 |
| created_at | DATETIME | Y | 创建时间 |
| updated_at | DATETIME | Y | 更新时间 |

### 4.3 `user_favorites`（用户收藏表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| user_id | BIGINT | Y | 用户 ID |
| product_id | BIGINT | Y | 商品 SPU ID |
| deleted | TINYINT | Y | 0 有效，1 取消收藏 |
| created_at | DATETIME | Y | 收藏时间 |
| updated_at | DATETIME | Y | 更新时间 |

> 约束建议：`UNIQUE(user_id, product_id)`。

### 4.4 `user_footprints`（浏览足迹表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| user_id | BIGINT | Y | 用户 ID |
| product_id | BIGINT | Y | 商品 SPU ID |
| source_page | VARCHAR(50) | N | 来源页面，如 `home`、`category` |
| viewed_at | DATETIME | Y | 浏览时间 |

### 4.5 `search_histories`（搜索历史表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| user_id | BIGINT | Y | 用户 ID |
| keyword | VARCHAR(100) | Y | 搜索词 |
| search_count | INT | Y | 搜索次数 |
| last_search_at | DATETIME | Y | 最近搜索时间 |

> 约束建议：`UNIQUE(user_id, keyword)`。

### 4.6 `user_points_accounts`（积分账户表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| user_id | BIGINT | Y | 用户 ID，唯一 |
| total_points | INT | Y | 累计积分 |
| available_points | INT | Y | 可用积分 |
| frozen_points | INT | Y | 冻结积分 |
| expire_points | INT | Y | 已过期待清理积分 |
| updated_at | DATETIME | Y | 更新时间 |

### 4.7 `user_points_logs`（积分流水表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| user_id | BIGINT | Y | 用户 ID |
| change_type | TINYINT | Y | 1 获取，2 抵扣，3 退款返还，4 过期，5 调整 |
| points | INT | Y | 正负积分值 |
| business_type | VARCHAR(30) | Y | `order`、`activity`、`admin_adjust` |
| business_id | BIGINT | N | 关联业务 ID |
| remark | VARCHAR(255) | N | 备注 |
| created_at | DATETIME | Y | 创建时间 |

### 4.8 `stored_value_cards`（储值卡/礼品卡表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| card_no | VARCHAR(64) | Y | 卡号，唯一 |
| card_type | TINYINT | Y | 1 储值卡，2 礼品卡 |
| user_id | BIGINT | N | 持卡用户 ID |
| card_name | VARCHAR(100) | N | 卡名称 |
| balance | DECIMAL(10,2) | Y | 当前余额 |
| total_amount | DECIMAL(10,2) | Y | 初始总额 |
| status | TINYINT | Y | 1 未激活，2 可用，3 冻结，4 作废，5 已过期 |
| expire_time | DATETIME | N | 过期时间 |
| activated_at | DATETIME | N | 激活时间 |
| created_at | DATETIME | Y | 创建时间 |
| updated_at | DATETIME | Y | 更新时间 |

### 4.9 `stored_value_logs`（储值卡流水表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| card_id | BIGINT | Y | 卡 ID |
| user_id | BIGINT | N | 用户 ID |
| change_type | TINYINT | Y | 1 充值，2 消费，3 退款返还，4 调整，5 激活 |
| amount | DECIMAL(10,2) | Y | 变动金额 |
| balance_after | DECIMAL(10,2) | Y | 变更后余额 |
| business_type | VARCHAR(30) | Y | `order`、`refund`、`admin_adjust` |
| business_id | BIGINT | N | 关联业务 ID |
| remark | VARCHAR(255) | N | 备注 |
| created_at | DATETIME | Y | 创建时间 |

---

## 5. 商品、筛选与内容域

### 5.1 `categories`（商品分类表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | INT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| parent_id | INT | N | 父分类 ID |
| name | VARCHAR(50) | Y | 分类名称 |
| code | VARCHAR(50) | Y | 分类编码，唯一 |
| icon_url | VARCHAR(255) | N | 图标 |
| banner_url | VARCHAR(255) | N | 分类头图 |
| sort_order | INT | Y | 排序 |
| status | TINYINT | Y | 1 显示，0 隐藏 |
| deleted | TINYINT | Y | 0 未删，1 已删 |
| created_at | DATETIME | Y | 创建时间 |
| updated_at | DATETIME | Y | 更新时间 |

### 5.2 `products`（商品 SPU 表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| product_no | VARCHAR(64) | Y | 商品编码，唯一 |
| category_id | INT | Y | 分类 ID |
| title | VARCHAR(120) | Y | 商品标题 |
| subtitle | VARCHAR(255) | N | 卖点文案 |
| product_type | VARCHAR(30) | Y | 床盖、套件、被芯等 |
| material_summary | VARCHAR(100) | N | 材质摘要 |
| main_image | VARCHAR(255) | Y | 主图 |
| min_price | DECIMAL(10,2) | Y | 最低售价 |
| max_price | DECIMAL(10,2) | Y | 最高售价 |
| original_min_price | DECIMAL(10,2) | N | 最低划线价 |
| sales_count | INT | Y | 累计销量 |
| favorite_count | INT | Y | 收藏数 |
| stock_status | TINYINT | Y | 1 有货，2 紧张，3 售罄 |
| is_new | TINYINT | Y | 是否新品 |
| is_hot | TINYINT | Y | 是否热销 |
| is_recommend | TINYINT | Y | 是否推荐 |
| status | TINYINT | Y | 1 上架，0 下架 |
| deleted | TINYINT | Y | 0 未删，1 已删 |
| sort_order | INT | Y | 排序 |
| created_at | DATETIME | Y | 创建时间 |
| updated_at | DATETIME | Y | 更新时间 |

### 5.3 `product_media`（商品媒体表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| product_id | BIGINT | Y | 商品 ID |
| media_type | TINYINT | Y | 1 主图，2 详情图，3 场景图，4 视频 |
| media_url | VARCHAR(255) | Y | 媒体地址 |
| cover_url | VARCHAR(255) | N | 视频封面 |
| sort_order | INT | Y | 排序 |
| created_at | DATETIME | Y | 创建时间 |

### 5.4 `product_detail_attrs`（商品详情属性表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| product_id | BIGINT | Y | 商品 ID |
| attr_name | VARCHAR(50) | Y | 属性名，如材质、支数、填充物 |
| attr_value | VARCHAR(255) | Y | 属性值 |
| group_name | VARCHAR(50) | N | 分组，如参数、洗护、套件组成 |
| sort_order | INT | Y | 排序 |
| created_at | DATETIME | Y | 创建时间 |

### 5.5 `product_spec_groups`（规格组表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| product_id | BIGINT | Y | 商品 ID |
| name | VARCHAR(50) | Y | 规格组名称，如尺寸、颜色、材质 |
| sort_order | INT | Y | 排序 |
| created_at | DATETIME | Y | 创建时间 |

### 5.6 `product_spec_values`（规格值表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| spec_group_id | BIGINT | Y | 规格组 ID |
| value | VARCHAR(50) | Y | 规格值 |
| image_url | VARCHAR(255) | N | 规格附图 |
| sort_order | INT | Y | 排序 |
| created_at | DATETIME | Y | 创建时间 |

### 5.7 `product_skus`（商品 SKU 表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| product_id | BIGINT | Y | 商品 ID |
| sku_code | VARCHAR(64) | Y | SKU 编码，唯一 |
| image_url | VARCHAR(255) | N | 当前规格主图 |
| specs_json | JSON | Y | 规格快照，如 `{"size":"1.8m","color":"奶白"}` |
| price | DECIMAL(10,2) | Y | 销售价 |
| original_price | DECIMAL(10,2) | N | 划线价 |
| cost_price | DECIMAL(10,2) | N | 成本价 |
| stock | INT | Y | 可售库存 |
| locked_stock | INT | Y | 锁定库存 |
| warning_stock | INT | Y | 预警库存 |
| sales_count | INT | Y | 销量 |
| weight | DECIMAL(10,2) | N | 重量（kg） |
| volume | DECIMAL(10,2) | N | 体积 |
| status | TINYINT | Y | 1 启用，0 禁用 |
| created_at | DATETIME | Y | 创建时间 |
| updated_at | DATETIME | Y | 更新时间 |

### 5.8 `sku_spec_relations`（SKU 与规格值关联表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| sku_id | BIGINT | Y | SKU ID |
| spec_group_id | BIGINT | Y | 规格组 ID |
| spec_value_id | BIGINT | Y | 规格值 ID |

### 5.9 `filter_attributes`（筛选属性定义表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| attr_code | VARCHAR(50) | Y | 筛选属性编码，如 `size`、`season` |
| attr_name | VARCHAR(50) | Y | 筛选属性名称 |
| input_type | TINYINT | Y | 1 单选，2 多选，3 区间 |
| sort_order | INT | Y | 排序 |
| status | TINYINT | Y | 1 启用，0 禁用 |
| created_at | DATETIME | Y | 创建时间 |
| updated_at | DATETIME | Y | 更新时间 |

### 5.10 `category_filter_attributes`（分类筛选项配置表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| category_id | INT | Y | 分类 ID |
| filter_attr_id | BIGINT | Y | 筛选属性 ID |
| is_quick_filter | TINYINT | Y | 1 是，0 否 |
| sort_order | INT | Y | 排序 |
| created_at | DATETIME | Y | 创建时间 |

### 5.11 `product_filter_values`（商品筛选值表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| product_id | BIGINT | Y | 商品 ID |
| filter_attr_id | BIGINT | Y | 筛选属性 ID |
| filter_value | VARCHAR(100) | Y | 筛选值，如 `1.8m`、`婚嫁` |
| created_at | DATETIME | Y | 创建时间 |

---

## 6. 内容、专题与推荐域

### 6.1 `banners`（轮播图表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| image_url | VARCHAR(255) | Y | 图片地址 |
| title | VARCHAR(100) | N | 标题 |
| subtitle | VARCHAR(255) | N | 副标题 |
| link_type | VARCHAR(20) | Y | `product`、`category`、`topic`、`url` |
| link_value | VARCHAR(255) | Y | 跳转值 |
| sort_order | INT | Y | 排序 |
| status | TINYINT | Y | 1 启用，0 停用 |
| start_time | DATETIME | N | 生效时间 |
| end_time | DATETIME | N | 结束时间 |
| created_at | DATETIME | Y | 创建时间 |
| updated_at | DATETIME | Y | 更新时间 |

### 6.2 `topics`（专题活动表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| topic_no | VARCHAR(64) | Y | 专题编码，唯一 |
| title | VARCHAR(100) | Y | 专题标题 |
| subtitle | VARCHAR(255) | N | 专题副标题 |
| cover_image | VARCHAR(255) | Y | 头图 |
| theme_type | VARCHAR(30) | Y | `wedding`、`seasonal`、`counter` |
| description | VARCHAR(500) | N | 简介 |
| content_json | JSON | N | 页面楼层/模块配置快照 |
| start_time | DATETIME | N | 开始时间 |
| end_time | DATETIME | N | 结束时间 |
| status | TINYINT | Y | 1 启用，0 停用 |
| sort_order | INT | Y | 排序 |
| created_at | DATETIME | Y | 创建时间 |
| updated_at | DATETIME | Y | 更新时间 |

### 6.3 `topic_products`（专题商品关联表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| topic_id | BIGINT | Y | 专题 ID |
| product_id | BIGINT | Y | 商品 ID |
| recommend_reason | VARCHAR(255) | N | 推荐理由 |
| sort_order | INT | Y | 排序 |
| created_at | DATETIME | Y | 创建时间 |

### 6.4 `recommend_positions`（推荐位表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| position_code | VARCHAR(50) | Y | 推荐位编码，如 `home_hot` |
| position_name | VARCHAR(100) | Y | 推荐位名称 |
| page_code | VARCHAR(50) | Y | 页面编码 |
| biz_type | VARCHAR(30) | Y | `product`、`topic`、`coupon` |
| status | TINYINT | Y | 1 启用，0 停用 |
| created_at | DATETIME | Y | 创建时间 |
| updated_at | DATETIME | Y | 更新时间 |

### 6.5 `recommend_items`（推荐位内容表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| position_id | BIGINT | Y | 推荐位 ID |
| biz_type | VARCHAR(30) | Y | `product`、`topic`、`coupon` |
| biz_id | BIGINT | Y | 业务对象 ID |
| ext_json | JSON | N | 扩展展示配置 |
| sort_order | INT | Y | 排序 |
| status | TINYINT | Y | 1 启用，0 停用 |
| start_time | DATETIME | N | 生效时间 |
| end_time | DATETIME | N | 失效时间 |
| created_at | DATETIME | Y | 创建时间 |
| updated_at | DATETIME | Y | 更新时间 |

### 6.6 `product_relations`（商品关联推荐表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| product_id | BIGINT | Y | 主商品 ID |
| related_product_id | BIGINT | Y | 关联商品 ID |
| relation_type | VARCHAR(30) | Y | `bundle`、`same_series`、`replacement`、`repurchase` |
| sort_order | INT | Y | 排序 |
| status | TINYINT | Y | 1 启用，0 停用 |
| created_at | DATETIME | Y | 创建时间 |
| updated_at | DATETIME | Y | 更新时间 |

### 6.7 `search_hot_keywords`（热门搜索词表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| keyword | VARCHAR(100) | Y | 热搜词 |
| sort_order | INT | Y | 排序 |
| status | TINYINT | Y | 1 启用，0 停用 |
| created_at | DATETIME | Y | 创建时间 |

### 6.8 `search_suggest_keywords`（搜索联想词表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| keyword | VARCHAR(100) | Y | 输入关键词 |
| suggest_word | VARCHAR(100) | Y | 联想词 |
| target_type | VARCHAR(20) | N | `product`、`category`、`topic` |
| target_id | BIGINT | N | 跳转目标 |
| weight | INT | Y | 权重 |
| status | TINYINT | Y | 1 启用，0 停用 |
| created_at | DATETIME | Y | 创建时间 |
| updated_at | DATETIME | Y | 更新时间 |

---

## 7. 交易域

### 7.1 `cart_items`（购物车表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| user_id | BIGINT | Y | 用户 ID |
| product_id | BIGINT | Y | 商品 SPU ID |
| sku_id | BIGINT | Y | SKU ID |
| quantity | INT | Y | 数量 |
| is_selected | TINYINT | Y | 1 已选，0 未选 |
| invalid_reason | VARCHAR(100) | N | 失效原因 |
| created_at | DATETIME | Y | 创建时间 |
| updated_at | DATETIME | Y | 更新时间 |

> 约束建议：`UNIQUE(user_id, sku_id)`。

### 7.2 `orders`（订单主表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| order_no | VARCHAR(64) | Y | 订单号，唯一 |
| user_id | BIGINT | Y | 用户 ID |
| order_type | TINYINT | Y | 1 普通订单，2 活动订单 |
| total_amount | DECIMAL(10,2) | Y | 商品总金额 |
| discount_amount | DECIMAL(10,2) | Y | 总优惠金额 |
| coupon_amount | DECIMAL(10,2) | Y | 优惠券抵扣 |
| points_amount | DECIMAL(10,2) | Y | 积分抵扣 |
| card_amount | DECIMAL(10,2) | Y | 储值卡抵扣 |
| freight_amount | DECIMAL(10,2) | Y | 运费 |
| pay_amount | DECIMAL(10,2) | Y | 实付金额 |
| status | TINYINT | Y | 10 待付款，20 待发货，30 待收货，40 已完成，50 已取消，60 售后中，70 已关闭 |
| pay_status | TINYINT | Y | 10 未支付，20 已支付，30 支付失败，40 部分退款，50 全额退款 |
| source_type | VARCHAR(30) | Y | `home`、`cart`、`topic` |
| pay_channel | TINYINT | N | 1 微信支付，2 储值卡混合支付 |
| consignee_info | JSON | Y | 地址快照 |
| price_snapshot | JSON | Y | 价格结算快照 |
| remark | VARCHAR(255) | N | 用户备注 |
| buyer_message | VARCHAR(255) | N | 买家留言 |
| payment_time | DATETIME | N | 支付时间 |
| delivery_time | DATETIME | N | 发货时间 |
| finish_time | DATETIME | N | 完成时间 |
| cancel_time | DATETIME | N | 取消时间 |
| cancel_reason | VARCHAR(255) | N | 取消原因 |
| close_time | DATETIME | N | 关闭时间 |
| auto_close_time | DATETIME | N | 自动关闭时间 |
| created_at | DATETIME | Y | 下单时间 |
| updated_at | DATETIME | Y | 更新时间 |

### 7.3 `order_items`（订单明细表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| order_id | BIGINT | Y | 订单 ID |
| product_id | BIGINT | Y | 商品 ID 快照 |
| product_title | VARCHAR(120) | Y | 商品标题快照 |
| product_image | VARCHAR(255) | Y | 商品主图快照 |
| sku_id | BIGINT | Y | SKU ID 快照 |
| sku_code | VARCHAR(64) | Y | SKU 编码快照 |
| sku_specs | VARCHAR(255) | Y | 规格快照 |
| unit_price | DECIMAL(10,2) | Y | 下单单价 |
| original_price | DECIMAL(10,2) | N | 划线价 |
| discount_amount | DECIMAL(10,2) | Y | 单项优惠金额 |
| quantity | INT | Y | 购买数量 |
| subtotal | DECIMAL(10,2) | Y | 小计金额 |
| refund_status | TINYINT | Y | 0 无售后，1 售后中，2 已退款，3 已换货 |
| created_at | DATETIME | Y | 创建时间 |

### 7.4 `payment_records`（支付流水表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| order_id | BIGINT | Y | 订单 ID |
| order_no | VARCHAR(64) | Y | 订单号 |
| pay_channel | TINYINT | Y | 支付渠道 |
| out_trade_no | VARCHAR(64) | Y | 商户单号 |
| transaction_id | VARCHAR(64) | N | 微信交易号 |
| pay_amount | DECIMAL(10,2) | Y | 支付金额 |
| pay_status | TINYINT | Y | 10 待支付，20 成功，30 失败，40 已退款 |
| fail_reason | VARCHAR(255) | N | 支付失败原因 |
| callback_payload | JSON | N | 回调报文 |
| paid_at | DATETIME | N | 支付成功时间 |
| refunded_at | DATETIME | N | 退款时间 |
| created_at | DATETIME | Y | 创建时间 |

### 7.5 `stock_reservations`（库存锁定记录表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| order_no | VARCHAR(64) | Y | 订单号 |
| order_id | BIGINT | N | 订单 ID |
| sku_id | BIGINT | Y | SKU ID |
| locked_qty | INT | Y | 锁定数量 |
| status | TINYINT | Y | 10 已锁定，20 已释放，30 已扣减 |
| expire_at | DATETIME | Y | 锁定失效时间 |
| released_at | DATETIME | N | 释放时间 |
| deducted_at | DATETIME | N | 扣减时间 |
| created_at | DATETIME | Y | 创建时间 |
| updated_at | DATETIME | Y | 更新时间 |

### 7.6 `inventory_logs`（库存流水表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| sku_id | BIGINT | Y | SKU ID |
| change_type | TINYINT | Y | 1 入库，2 锁定，3 释放，4 扣减，5 退回，6 调整 |
| change_qty | INT | Y | 变动数量 |
| stock_before | INT | Y | 变更前可售库存 |
| stock_after | INT | Y | 变更后可售库存 |
| locked_before | INT | Y | 变更前锁定库存 |
| locked_after | INT | Y | 变更后锁定库存 |
| business_type | VARCHAR(30) | Y | `order`、`refund`、`manual` |
| business_id | BIGINT | N | 关联业务 ID |
| remark | VARCHAR(255) | N | 备注 |
| created_at | DATETIME | Y | 创建时间 |

### 7.7 `shipments`（发货表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| order_id | BIGINT | Y | 订单 ID |
| shipment_no | VARCHAR(64) | Y | 发货单号，唯一 |
| company_code | VARCHAR(30) | Y | 物流公司编码 |
| company_name | VARCHAR(50) | Y | 物流公司名称 |
| tracking_no | VARCHAR(64) | Y | 运单号 |
| ship_status | TINYINT | Y | 10 待发货，20 已发货，30 已签收，40 异常 |
| receiver_name | VARCHAR(50) | N | 收件人 |
| receiver_phone_mask | VARCHAR(20) | N | 收件人脱敏手机号 |
| shipped_at | DATETIME | N | 发货时间 |
| received_at | DATETIME | N | 签收时间 |
| created_at | DATETIME | Y | 创建时间 |
| updated_at | DATETIME | Y | 更新时间 |

### 7.8 `shipment_tracks`（物流轨迹表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| shipment_id | BIGINT | Y | 发货表 ID |
| node_time | DATETIME | Y | 节点时间 |
| node_status | VARCHAR(30) | Y | 节点状态，如 `signed` |
| node_content | VARCHAR(255) | Y | 节点内容 |
| location | VARCHAR(100) | N | 所在地 |
| operator | VARCHAR(50) | N | 操作主体 |
| source_type | TINYINT | Y | 1 物流接口，2 人工录入 |
| created_at | DATETIME | Y | 创建时间 |

### 7.9 `order_logs`（订单操作日志表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| order_id | BIGINT | Y | 订单 ID |
| action | VARCHAR(50) | Y | 如 `USER_PAY`、`ADMIN_SHIP` |
| operator_type | TINYINT | Y | 1 用户，2 管理员，3 系统 |
| operator_id | BIGINT | N | 操作人 ID |
| remark | VARCHAR(255) | N | 备注 |
| ext_json | JSON | N | 扩展信息 |
| created_at | DATETIME | Y | 操作时间 |

---

## 8. 售后域

### 8.1 `after_sale_orders`（售后单表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| after_sale_no | VARCHAR(64) | Y | 售后单号，唯一 |
| order_id | BIGINT | Y | 订单 ID |
| order_item_id | BIGINT | Y | 订单明细 ID |
| user_id | BIGINT | Y | 用户 ID |
| type | TINYINT | Y | 1 仅退款，2 退货退款，3 换货 |
| reason_code | VARCHAR(30) | Y | 售后原因编码 |
| reason_desc | VARCHAR(255) | N | 补充说明 |
| evidence_urls | JSON | N | 凭证图片 |
| apply_amount | DECIMAL(10,2) | N | 申请退款金额 |
| approved_amount | DECIMAL(10,2) | N | 审核通过金额 |
| status | TINYINT | Y | 10 待审核，20 待退货，30 待收货，40 退款中，50 已退款，60 已完成，70 已驳回 |
| refund_status | TINYINT | Y | 0 未退款，1 退款中，2 已退款 |
| audit_status | TINYINT | Y | 10 待审核，20 通过，30 驳回 |
| audit_remark | VARCHAR(255) | N | 审核备注 |
| reject_reason | VARCHAR(255) | N | 驳回原因 |
| refund_channel | VARCHAR(30) | N | `wechat`、`card` |
| refund_time | DATETIME | N | 退款时间 |
| close_time | DATETIME | N | 关闭时间 |
| created_at | DATETIME | Y | 创建时间 |
| updated_at | DATETIME | Y | 更新时间 |

### 8.2 `after_sale_return_shipments`（售后退货物流表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| after_sale_id | BIGINT | Y | 售后单 ID |
| sender_type | TINYINT | Y | 1 用户寄回，2 商家换货寄出 |
| company_name | VARCHAR(50) | Y | 物流公司 |
| tracking_no | VARCHAR(64) | Y | 运单号 |
| address_snapshot | JSON | N | 寄回/寄出地址快照 |
| shipped_at | DATETIME | N | 发货时间 |
| received_at | DATETIME | N | 收货时间 |
| status | TINYINT | Y | 10 待寄出，20 运输中，30 已收货 |
| created_at | DATETIME | Y | 创建时间 |
| updated_at | DATETIME | Y | 更新时间 |

### 8.3 `after_sale_logs`（售后日志表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| after_sale_id | BIGINT | Y | 售后单 ID |
| action | VARCHAR(50) | Y | `APPLY`、`APPROVE`、`REJECT`、`REFUND` |
| operator_type | TINYINT | Y | 1 用户，2 管理员，3 系统 |
| operator_id | BIGINT | N | 操作人 ID |
| remark | VARCHAR(255) | N | 备注 |
| ext_json | JSON | N | 扩展字段 |
| created_at | DATETIME | Y | 创建时间 |

---

## 9. 营销与优惠域

### 9.1 `coupons`（优惠券模板表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| coupon_no | VARCHAR(64) | Y | 券模板编号，唯一 |
| name | VARCHAR(100) | Y | 券名称 |
| type | TINYINT | Y | 1 满减，2 折扣 |
| value | DECIMAL(10,2) | Y | 面额或折扣值 |
| threshold | DECIMAL(10,2) | Y | 使用门槛 |
| scope_type | TINYINT | Y | 1 全场，2 指定分类，3 指定商品 |
| can_stack | TINYINT | Y | 是否可叠加 |
| receive_limit_per_user | INT | Y | 单用户可领取次数 |
| total_count | INT | Y | 发放总量 |
| remain_count | INT | Y | 剩余库存 |
| use_rule_desc | VARCHAR(255) | N | 使用规则说明 |
| start_time | DATETIME | Y | 生效时间 |
| end_time | DATETIME | Y | 失效时间 |
| status | TINYINT | Y | 1 生效，0 失效 |
| created_at | DATETIME | Y | 创建时间 |
| updated_at | DATETIME | Y | 更新时间 |

### 9.2 `coupon_scope_relations`（优惠券适用范围表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| coupon_id | BIGINT | Y | 优惠券 ID |
| scope_type | TINYINT | Y | 2 分类，3 商品 |
| target_id | BIGINT | Y | 分类 ID 或商品 ID |
| created_at | DATETIME | Y | 创建时间 |

### 9.3 `user_coupons`（用户领券表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| user_id | BIGINT | Y | 用户 ID |
| coupon_id | BIGINT | Y | 优惠券模板 ID |
| source_type | VARCHAR(30) | Y | `manual`、`activity`、`new_user` |
| status | TINYINT | Y | 0 未使用，1 已使用，2 已过期，3 已锁定 |
| order_id | BIGINT | N | 核销订单 ID |
| receive_time | DATETIME | Y | 领取时间 |
| lock_time | DATETIME | N | 锁券时间 |
| use_time | DATETIME | N | 使用时间 |
| expire_time | DATETIME | Y | 过期时间 |
| created_at | DATETIME | Y | 创建时间 |
| updated_at | DATETIME | Y | 更新时间 |

---

## 10. 后台与权限域

### 10.1 `admin_users`（后台用户表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| username | VARCHAR(50) | Y | 登录名，唯一 |
| password_hash | VARCHAR(255) | Y | 密码摘要 |
| real_name | VARCHAR(50) | N | 姓名 |
| phone | VARCHAR(20) | N | 联系电话 |
| status | TINYINT | Y | 1 启用，0 禁用 |
| created_at | DATETIME | Y | 创建时间 |
| updated_at | DATETIME | Y | 更新时间 |

### 10.2 `admin_roles`（后台角色表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| role_name | VARCHAR(50) | Y | 角色名称 |
| role_code | VARCHAR(50) | Y | 角色编码，唯一 |
| created_at | DATETIME | Y | 创建时间 |

### 10.3 `admin_user_roles`（后台用户角色关联表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| admin_user_id | BIGINT | Y | 后台用户 ID |
| role_id | BIGINT | Y | 角色 ID |

### 10.4 `operation_logs`（后台操作日志表）
| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | BIGINT | Y | 主键 |
| _openid | VARCHAR(64) | Y | CloudBase 用户标识 |
| operator_id | BIGINT | Y | 操作人 ID |
| module | VARCHAR(50) | Y | 模块，如商品、订单、售后 |
| action | VARCHAR(50) | Y | 操作类型 |
| target_id | BIGINT | N | 目标业务 ID |
| content | VARCHAR(500) | N | 操作内容 |
| created_at | DATETIME | Y | 创建时间 |

---

## 11. 关键索引与约束建议

### 11.1 唯一索引
- `users(openid)`
- `categories(code)`
- `products(product_no)`
- `product_skus(sku_code)`
- `topics(topic_no)`
- `orders(order_no)`
- `shipments(shipment_no)`
- `after_sale_orders(after_sale_no)`
- `coupons(coupon_no)`
- `stored_value_cards(card_no)`
- `admin_users(username)`
- `admin_roles(role_code)`
- `cart_items(user_id, sku_id)`
- `user_favorites(user_id, product_id)`
- `search_histories(user_id, keyword)`

### 11.2 联合索引
- `products(category_id, status, sort_order)`
- `products(status, is_new, is_hot, sort_order)`
- `product_skus(product_id, status)`
- `product_filter_values(filter_attr_id, filter_value)`
- `topic_products(topic_id, sort_order)`
- `recommend_items(position_id, status, sort_order)`
- `orders(user_id, status, created_at)`
- `orders(pay_status, auto_close_time)`
- `order_items(order_id)`
- `payment_records(order_id, pay_status)`
- `stock_reservations(order_no, sku_id, status)`
- `inventory_logs(sku_id, created_at)`
- `shipments(order_id, ship_status)`
- `shipment_tracks(shipment_id, node_time)`
- `after_sale_orders(order_id, order_item_id, status)`
- `after_sale_logs(after_sale_id, created_at)`
- `user_coupons(user_id, status, expire_time)`
- `coupon_scope_relations(coupon_id, scope_type, target_id)`
- `user_footprints(user_id, viewed_at)`

### 11.3 业务约束建议
1. 一个订单明细同一时刻仅允许存在一个进行中的售后单。
2. 订单支付成功后，`stock_reservations` 必须从“已锁定”流转到“已扣减”。
3. 订单关闭后，未扣减的库存锁定必须释放。
4. `user_coupons` 在结算时应先锁定，再核销，避免并发重复使用。
5. 商品下架或 SKU 禁用后，购物车中对应商品需标记 `invalid_reason`。

---

## 12. 核心状态枚举建议

### 12.1 订单状态 `orders.status`
- `10` 待付款
- `20` 待发货
- `30` 待收货
- `40` 已完成
- `50` 已取消
- `60` 售后中
- `70` 已关闭

### 12.2 支付状态 `orders.pay_status` / `payment_records.pay_status`
- `10` 未支付
- `20` 已支付
- `30` 支付失败
- `40` 部分退款
- `50` 全额退款

### 12.3 发货状态 `shipments.ship_status`
- `10` 待发货
- `20` 已发货
- `30` 已签收
- `40` 异常

### 12.4 售后状态 `after_sale_orders.status`
- `10` 待审核
- `20` 待退货
- `30` 待收货
- `40` 退款中
- `50` 已退款
- `60` 已完成
- `70` 已驳回

### 12.5 库存锁定状态 `stock_reservations.status`
- `10` 已锁定
- `20` 已释放
- `30` 已扣减

---

## 13. V3 相比 V2 的关键升级点
1. **补齐专题运营**：新增 `topics`、`topic_products`。
2. **补齐筛选建模**：新增 `filter_attributes`、`category_filter_attributes`、`product_filter_values`。
3. **补齐推荐位**：新增 `recommend_positions`、`recommend_items`、`product_relations`。
4. **补齐联想搜索**：新增 `search_suggest_keywords`。
5. **补齐库存锁定**：新增 `stock_reservations`、`inventory_logs`。
6. **补齐物流轨迹**：新增 `shipment_tracks`。
7. **补齐售后结果表达**：增强 `after_sale_orders`，新增 `after_sale_return_shipments`。
8. **补齐优惠券范围**：新增 `coupon_scope_relations`。
9. **增强可落地性**：统一 `_openid`、索引、状态机、快照、约束建议。

---

## 14. 建表落地顺序建议
1. 基础主数据：`users`、`categories`、`products`、`product_skus`
2. 商品扩展：媒体、详情属性、规格、筛选属性、关联推荐
3. 内容运营：Banner、专题、推荐位、搜索词
4. 交易主链路：购物车、订单、订单明细、支付、库存锁定、库存流水
5. 履约链路：发货、物流轨迹、订单日志
6. 售后链路：售后单、退货物流、售后日志
7. 资产营销：积分、储值卡、优惠券、用户券
8. 后台权限：后台账号、角色、日志

---

## 15. 结论
V3 版数据库设计已经覆盖当前小程序已开发页面与下一阶段联调重点，能够支撑：
- 首页/分类/搜索/专题/推荐
- 商品详情与复杂规格切换
- 购物车、下单、支付、库存锁定
- 订单、物流轨迹、售后详情
- 收藏、足迹、优惠券、积分、礼品卡
- 后台商品、订单、运营、权限管理

若下一步进入真实建库阶段，建议按本文件直接拆解为 `CREATE TABLE` DDL，并优先落地第 14 节中的前 6 组核心表。
