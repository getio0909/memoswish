# MCP 工具、资源与提示参考

<!-- 由 scripts/gen-references 生成，禁止手改。 -->

由服务端代码离线生成。运行 `scripts/gen-references --write` 更新，`scripts/gen-references --check` 只检查漂移。生成机制见 [说明](README.md)。

MCP 协商版本由 SDK handler 限定为 2025-11-25、2025-06-18。HTTP 使用无会话管理器，不签发会话 ID，认证后的 GET/HEAD/DELETE 返回 405，传入会话头被忽略。版本、预算及安全边界见 [MCP 接口](../mcp.md#1-传输与认证)。

<!-- OAuth 权限策略 SHA-256 9422e39fef34426487677dd9d730249d741cf29d817cde46d7c2baae9f54591a -->

工具来自实际 `tools/list`，包含参数 Schema、描述和注解。权限列调用 HTTP OAuth 预检函数，各参数组合保留独立结果。OAuth 还要求当前角色允许这些权限。JWT/API Token/stdio 的领域层权限检查与例外见 [MCP 认证边界](../mcp.md#1-传输与认证)。

条件权限回归见 [HTTP OAuth 测试](../../server/crates/memoswishd/src/oauth_tests.rs)，工具、资源与提示行为见 [MCP 测试](../../server/crates/memoswish-mcp/src/server.rs)。

| 工具 | 说明 | 只读提示 | 破坏性提示 |
| --- | --- | --- | --- |
| `community_publish_propose` | Requires explicit community:publish OAuth consent and the workspace owner or admin. Select workspace-published card revisions and the publisher's saved pseudonym. Return the proposal ID, digest and human confirmation URL. Never approves or publishes drafts. | false | false |
| `community_publication_status` | Look up a proposal created by the same OAuth grant and workspace. Returns its approval status and published version when approved. | true | false |
| `community_owner_card_reports` | List grouped reports on your published cards in the current workspace, with the reported snapshot and counts by reason. Requires content:read and explicit community:publish OAuth consent. | true | false |
| `card_save` | Strict CAS save. Defaults to draft; publish=true atomically saves and publishes. Provenance is an unverified caller claim. No automatic TTS. | false | false |
| `card_publish` | Require observed expected_revision. Publishing only enables learning inside the tenant. | false | false |
| `card_report` | Report the observed revision; references are unverified claims. | false | false |
| `deck_list` | List all decks of the current tenant with card counts. | true | false |
| `deck_create` | Create a new deck (a themed collection of micro cards). | false | false |
| `deck_delete` | Delete a deck and all of its cards. Irreversible. | false | true |
| `card_list` | List cards, optionally filtered by deck, with pagination. | true | false |
| `card_get` | Fetch a single card including TTS track, word timestamps and BGM binding. | true | false |
| `card_upsert` | Create or update up to 200 structured micro cards (front/back faces, code snippets, tags). By default synthesizes TTS with word-level timestamps for karaoke subtitles, and can attach BGM in the same call. | false | false |
| `card_delete` | Delete a single card. Irreversible. | false | true |
| `material_slice` | Deterministically slice semi-structured text (term :: definition lines, Q:/A: pairs, Markdown sections with code blocks) into card drafts. Preview by default; set commit=true to save. For complex material, slice it yourself and call card_upsert. | false | false |
| `tts_engines` | List available TTS engines and voices, plus the default engine. | true | false |
| `tts_submit` | Atomically accept 1..=100 targets under a caller request_id. Replay the same command to recover the original mapping; altered commands conflict. Attachments recover after disconnect or restart. | false | false |
| `tts_submission_status` | Read ordered immutable per-target receipts owned by the current caller. Complete means every item has a terminal receipt, including failures. | true | false |
| `tts_synthesize` | (Re)generate TTS audio with word-level timestamps for the given cards and attach it. Consumes TTS quota (cached by content hash). | false | false |
| `bgm_list` | List background music tracks available to the tenant (shared + private). | true | false |
| `bgm_match` | Rank BGM tracks by mood tags, energy (0-1) and BPM. | true | false |
| `bgm_assign` | Attach a BGM track to cards or a whole deck, with switching policy (continue &#124; switch_on_theme &#124; silence), theme key and base volume. Ducking under TTS is handled by the app. | false | false |
| `bgm_generate` | Generate a royalty-free seamless 30s synth pad and add it to the tenant library. | false | false |
| `bgm_clip` | Materialize one integer PCM frame range as the complete loop; inherit source rights. | false | false |
| `bgm_upload` | Upload a licensed PCM WAV track (base64, <= 10 MiB) to the tenant library. | false | false |
| `feed_preview` | Preview what the learner's infinite feed would serve next, including reasons (due/new/reinforce/surprise) and the prefetch manifest. | true | false |
| `learning_stats` | Aggregate learning statistics for all decks or one deck: total/seen/due/starred cards and average retrievability. | true | false |
| `explanation_reconcile` | Settle original explanation accounting against verified usage or affirmative no-charge evidence. Requires billing:manage. | false | false |
| `explanation_lookup` | Look up a durable explanation request without executing the provider. | true | false |
| `card_explain` | Generate a deep explanation (summary, key points, analogy, and follow-up questions) for a card, optionally answering a specific learner question. | false | false |
| `deck_export_portable` | Export bounded self-contained DeckPack 2.0 including media. | true | false |
| `deck_import_portable` | Import embedded media atomically without TTS generation. | false | false |
| `deck_export` | Export legacy DeckPack 1.0 content references; use deck_export_portable for self-contained media. | true | false |
| `deck_import_apkg` | Import an Anki .apkg (base64, <= 10 MiB) into a fresh deck. Requires content:write and media:write for retained images. Audio is omitted with warnings. Each import takes up to 500 cards; for a larger file, call again with part 0, 1, 2 and so on until every card in cards_total is covered. Study progress in the file carries over when the credential has feedback:write. | false | false |
| `deck_import_status` | Read the original credential-owned import disposition without executing work. | true | false |
| `deck_import` | Import a DeckPack JSON bundle into a new deck and optionally synthesize TTS for all imported cards. | false | false |

## `community_publish_propose`

| 参数组合 | OAuth 预检权限 |
| --- | --- |
| `省略可选参数` | community:publish |

```json
{
  "annotations": {
    "destructiveHint": false,
    "openWorldHint": false,
    "readOnlyHint": false,
    "title": "Propose a public community snapshot"
  },
  "description": "Requires explicit community:publish OAuth consent and the workspace owner or admin. Select workspace-published card revisions and the publisher's saved pseudonym. Return the proposal ID, digest and human confirmation URL. Never approves or publishes drafts.",
  "inputSchema": {
    "$defs": {
      "CommunityBgmPreset": {
        "description": "仅引用随实例提供的合成预设，发布时仍须检查再分发资格。",
        "enum": [
          "bgm_calm_pad",
          "bgm_focus_pad",
          "bgm_upbeat_pulse",
          "bgm_epic_drone"
        ],
        "type": "string"
      },
      "CommunitySourceCard": {
        "additionalProperties": false,
        "properties": {
          "card_id": {
            "type": "string"
          },
          "public_tags": {
            "description": "明确选入公开背面的源卡标签。",
            "items": {
              "type": "string"
            },
            "maxItems": 16,
            "type": "array"
          },
          "revision": {
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          }
        },
        "required": [
          "card_id",
          "revision"
        ],
        "type": "object"
      },
      "PublicationTarget": {
        "oneOf": [
          {
            "additionalProperties": false,
            "properties": {
              "action": {
                "const": "publish",
                "type": "string"
              }
            },
            "required": [
              "action"
            ],
            "type": "object"
          },
          {
            "additionalProperties": false,
            "properties": {
              "action": {
                "const": "update",
                "type": "string"
              },
              "expected_version": {
                "format": "uint32",
                "minimum": 0,
                "type": "integer"
              },
              "public_deck_id": {
                "type": "string"
              }
            },
            "required": [
              "action",
              "public_deck_id",
              "expected_version"
            ],
            "type": "object"
          }
        ]
      }
    },
    "additionalProperties": false,
    "properties": {
      "bgm_preset_id": {
        "anyOf": [
          {
            "$ref": "#/$defs/CommunityBgmPreset"
          },
          {
            "type": "null"
          }
        ]
      },
      "cards": {
        "items": {
          "$ref": "#/$defs/CommunitySourceCard"
        },
        "type": "array"
      },
      "credits": {
        "type": "string"
      },
      "description": {
        "type": "string"
      },
      "difficulty": {
        "type": [
          "string",
          "null"
        ]
      },
      "language": {
        "type": "string"
      },
      "modification_note": {
        "type": "string"
      },
      "pseudonym": {
        "type": "string"
      },
      "rights_statement": {
        "type": "string"
      },
      "source_deck_id": {
        "type": "string"
      },
      "source_deck_revision": {
        "format": "uint32",
        "minimum": 0,
        "type": "integer"
      },
      "sources": {
        "items": {
          "type": "string"
        },
        "type": "array"
      },
      "tags": {
        "items": {
          "type": "string"
        },
        "type": "array"
      },
      "target": {
        "$ref": "#/$defs/PublicationTarget"
      },
      "title": {
        "type": "string"
      }
    },
    "required": [
      "target",
      "source_deck_id",
      "source_deck_revision",
      "cards",
      "title",
      "description",
      "tags",
      "language",
      "pseudonym",
      "credits",
      "sources",
      "rights_statement",
      "modification_note"
    ],
    "type": "object"
  },
  "name": "community_publish_propose",
  "title": "Propose a public community snapshot"
}
```

## `community_publication_status`

| 参数组合 | OAuth 预检权限 |
| --- | --- |
| `省略可选参数` | community:publish |

```json
{
  "annotations": {
    "destructiveHint": false,
    "openWorldHint": false,
    "readOnlyHint": true,
    "title": "Check a community proposal"
  },
  "description": "Look up a proposal created by the same OAuth grant and workspace. Returns its approval status and published version when approved.",
  "inputSchema": {
    "additionalProperties": false,
    "properties": {
      "proposal_id": {
        "type": "string"
      }
    },
    "required": [
      "proposal_id"
    ],
    "type": "object"
  },
  "name": "community_publication_status",
  "title": "Check a community proposal"
}
```

## `community_owner_card_reports`

| 参数组合 | OAuth 预检权限 |
| --- | --- |
| `省略可选参数` | community:publish + content:read |

```json
{
  "annotations": {
    "destructiveHint": false,
    "openWorldHint": false,
    "readOnlyHint": true,
    "title": "List open reports on published cards"
  },
  "description": "List grouped reports on your published cards in the current workspace, with the reported snapshot and counts by reason. Requires content:read and explicit community:publish OAuth consent.",
  "inputSchema": {
    "additionalProperties": false,
    "properties": {
      "cursor": {
        "type": [
          "string",
          "null"
        ]
      },
      "limit": {
        "format": "uint32",
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "name": "community_owner_card_reports",
  "title": "List open reports on published cards"
}
```

## `card_save`

| 参数组合 | OAuth 预检权限 |
| --- | --- |
| `省略可选参数` | content:write |

```json
{
  "annotations": {
    "destructiveHint": false,
    "openWorldHint": false,
    "readOnlyHint": false,
    "title": "Save private card"
  },
  "description": "Strict CAS save. Defaults to draft; publish=true atomically saves and publishes. Provenance is an unverified caller claim. No automatic TTS.",
  "inputSchema": {
    "$defs": {
      "AssetRef": {
        "description": "二进制资产引用（音频、图片等）。`sha256` 同时作为客户端磁盘缓存键。",
        "properties": {
          "bytes": {
            "description": "字节数。",
            "format": "uint64",
            "minimum": 0,
            "type": "integer"
          },
          "key": {
            "description": "对象存储内部键，例如 `tenants/<tid>/tts/<sha>.wav`。",
            "type": "string"
          },
          "mime": {
            "description": "MIME 类型，例如 `audio/wav`。",
            "type": "string"
          },
          "sha256": {
            "description": "内容 SHA-256（小写十六进制）。",
            "type": "string"
          },
          "url": {
            "description": "可直接下载的 URL；以 `/` 开头时表示相对于服务端 base URL。",
            "type": "string"
          }
        },
        "required": [
          "key",
          "url",
          "mime",
          "bytes",
          "sha256"
        ],
        "type": "object"
      },
      "CardDraft": {
        "description": "卡片草稿：AI Agent / 导入工具提交的结构化卡片。`id` 为空表示新建，否则更新。",
        "properties": {
          "attributes": {
            "additionalProperties": true,
            "default": {},
            "description": "领域自由扩展键值。",
            "type": "object"
          },
          "back": {
            "$ref": "#/$defs/CardFace",
            "default": {
              "blocks": [],
              "title": ""
            }
          },
          "deck_id": {
            "type": "string"
          },
          "ducking": {
            "anyOf": [
              {
                "$ref": "#/$defs/DuckingParams"
              },
              {
                "type": "null"
              }
            ]
          },
          "expected_revision": {
            "description": "更新时可选的前置版本；缺省保留 2.x 的最后写入语义。",
            "format": "uint32",
            "minimum": 0,
            "type": [
              "integer",
              "null"
            ]
          },
          "front": {
            "$ref": "#/$defs/CardFace"
          },
          "id": {
            "type": [
              "string",
              "null"
            ]
          },
          "language": {
            "description": "缺省时继承卡组语言。",
            "type": [
              "string",
              "null"
            ]
          },
          "tags": {
            "default": [],
            "items": {
              "type": "string"
            },
            "type": "array"
          },
          "template": {
            "description": "开放模板标识（如 `\"basic\"`、`\"term\"`、`\"code\"`、`\"formula\"`、`\"qa\"`），缺省时使用 `\"basic\"`。",
            "type": [
              "string",
              "null"
            ]
          },
          "visual": {
            "anyOf": [
              {
                "$ref": "#/$defs/CardVisual"
              },
              {
                "type": "null"
              }
            ]
          }
        },
        "required": [
          "deck_id",
          "front"
        ],
        "type": "object"
      },
      "CardFace": {
        "description": "卡片的某一面。",
        "properties": {
          "blocks": {
            "default": [],
            "description": "内容块，按顺序渲染。",
            "items": {
              "$ref": "#/$defs/ContentBlock"
            },
            "type": "array"
          },
          "subtitle": {
            "description": "副标题：发音 / 拼音 / 年代 / 化学式 / 作者等任意短注释。",
            "type": [
              "string",
              "null"
            ]
          },
          "title": {
            "default": "",
            "description": "主标题（正面通常是要记住的对象或问题；背面可为空）。",
            "type": "string"
          },
          "title_lang": {
            "description": "主标题的独立发音语言。",
            "maxLength": 64,
            "minLength": 1,
            "type": [
              "string",
              "null"
            ]
          },
          "title_pronunciation_audio": {
            "anyOf": [
              {
                "$ref": "#/$defs/AssetRef"
              },
              {
                "type": "null"
              }
            ]
          }
        },
        "type": "object"
      },
      "CardVisual": {
        "description": "卡片视觉主题。",
        "properties": {
          "accent": {
            "description": "强调色（卡拉 OK 高亮色）`#RRGGBB`。",
            "type": "string"
          },
          "background": {
            "description": "背景色 `#RRGGBB`。",
            "type": "string"
          },
          "image": {
            "anyOf": [
              {
                "$ref": "#/$defs/AssetRef"
              },
              {
                "type": "null"
              }
            ]
          }
        },
        "required": [
          "background",
          "accent"
        ],
        "type": "object"
      },
      "ContentBlock": {
        "description": "卡面内容块。以 `type` 字段区分；客户端必须容忍未知的 `type`（跳过或降级为纯文本）。",
        "oneOf": [
          {
            "description": "文本，支持轻量 Markdown（粗体、斜体、行内代码、链接）。",
            "properties": {
              "lang": {
                "maxLength": 64,
                "minLength": 1,
                "type": [
                  "string",
                  "null"
                ]
              },
              "pronunciation_audio": {
                "anyOf": [
                  {
                    "$ref": "#/$defs/AssetRef"
                  },
                  {
                    "type": "null"
                  }
                ]
              },
              "text": {
                "type": "string"
              },
              "type": {
                "const": "text",
                "type": "string"
              }
            },
            "required": [
              "type",
              "text"
            ],
            "type": "object"
          },
          {
            "description": "代码片段。",
            "properties": {
              "highlight_lines": {
                "description": "需要高亮的行号（从 1 开始）。",
                "items": {
                  "format": "uint32",
                  "minimum": 0,
                  "type": "integer"
                },
                "type": "array"
              },
              "language": {
                "description": "语言标识，例如 `rust`、`python`、`sql`。",
                "type": "string"
              },
              "source": {
                "type": "string"
              },
              "type": {
                "const": "code",
                "type": "string"
              }
            },
            "required": [
              "type",
              "language",
              "source"
            ],
            "type": "object"
          },
          {
            "description": "数学 / 化学公式（LaTeX）。",
            "properties": {
              "display": {
                "default": false,
                "description": "是否独立成行展示。",
                "type": "boolean"
              },
              "latex": {
                "type": "string"
              },
              "type": {
                "const": "math",
                "type": "string"
              }
            },
            "required": [
              "type",
              "latex"
            ],
            "type": "object"
          },
          {
            "description": "图片。",
            "properties": {
              "alt": {
                "default": "",
                "description": "替代文本（无障碍 + 图片加载失败时显示）。",
                "type": "string"
              },
              "asset": {
                "$ref": "#/$defs/AssetRef"
              },
              "type": {
                "const": "image",
                "type": "string"
              }
            },
            "required": [
              "type",
              "asset"
            ],
            "type": "object"
          },
          {
            "description": "引用 / 名言。",
            "properties": {
              "lang": {
                "maxLength": 64,
                "minLength": 1,
                "type": [
                  "string",
                  "null"
                ]
              },
              "pronunciation_audio": {
                "anyOf": [
                  {
                    "$ref": "#/$defs/AssetRef"
                  },
                  {
                    "type": "null"
                  }
                ]
              },
              "source": {
                "type": [
                  "string",
                  "null"
                ]
              },
              "text": {
                "type": "string"
              },
              "type": {
                "const": "quote",
                "type": "string"
              }
            },
            "required": [
              "type",
              "text"
            ],
            "type": "object"
          },
          {
            "description": "列表。",
            "properties": {
              "items": {
                "items": {
                  "type": "string"
                },
                "type": "array"
              },
              "ordered": {
                "default": false,
                "type": "boolean"
              },
              "type": {
                "const": "list",
                "type": "string"
              }
            },
            "required": [
              "type",
              "items"
            ],
            "type": "object"
          },
          {
            "description": "表格。",
            "properties": {
              "header": {
                "default": [],
                "items": {
                  "type": "string"
                },
                "type": "array"
              },
              "rows": {
                "items": {
                  "items": {
                    "type": "string"
                  },
                  "type": "array"
                },
                "type": "array"
              },
              "type": {
                "const": "table",
                "type": "string"
              }
            },
            "required": [
              "type",
              "rows"
            ],
            "type": "object"
          },
          {
            "description": "外部链接。",
            "properties": {
              "title": {
                "type": [
                  "string",
                  "null"
                ]
              },
              "type": {
                "const": "link",
                "type": "string"
              },
              "url": {
                "type": "string"
              }
            },
            "required": [
              "type",
              "url"
            ],
            "type": "object"
          }
        ]
      },
      "ContentProvenance": {
        "description": "来源字段均为调用方声明，不表示服务端核实。",
        "properties": {
          "attribution": {
            "default": "",
            "type": "string"
          },
          "method": {
            "default": "",
            "type": "string"
          },
          "provider_claim": {
            "type": [
              "string",
              "null"
            ]
          },
          "rights": {
            "default": "",
            "type": "string"
          },
          "source_generation_claim": {
            "type": [
              "string",
              "null"
            ]
          },
          "source_id": {
            "type": [
              "string",
              "null"
            ]
          },
          "source_id_is_digest": {
            "description": "true 表示 source_id 为原始 UTF-8 身份的 sha256:hex 摘要；缺省为原文。",
            "type": "boolean"
          },
          "source_publication_claim": {
            "type": [
              "string",
              "null"
            ]
          },
          "source_revision": {
            "format": "uint32",
            "minimum": 0,
            "type": [
              "integer",
              "null"
            ]
          },
          "sources": {
            "default": [],
            "items": {
              "type": "string"
            },
            "type": "array"
          }
        },
        "type": "object"
      },
      "DuckCurve": {
        "description": "闪避包络曲线形状。",
        "enum": [
          "linear",
          "ease_out",
          "exponential"
        ],
        "type": "string"
      },
      "DuckingParams": {
        "description": "音频闪避（Audio Ducking）参数：TTS 发声时压低 BGM。",
        "properties": {
          "attack_ms": {
            "description": "压低所用时间（毫秒），规范要求 <= 150。",
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          },
          "curve": {
            "$ref": "#/$defs/DuckCurve",
            "default": "ease_out"
          },
          "duck_ratio": {
            "description": "闪避后 BGM 音量占基础音量的比例，推荐 0.2 ~ 0.3。",
            "format": "float",
            "type": "number"
          },
          "hold_ms": {
            "description": "TTS 结束后保持压低的时间（毫秒），避免词间呼吸导致音量抖动。",
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          },
          "release_ms": {
            "description": "恢复所用时间（毫秒）。",
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          }
        },
        "required": [
          "duck_ratio",
          "attack_ms",
          "hold_ms",
          "release_ms"
        ],
        "type": "object"
      }
    },
    "description": "更新必须携带 card.expected_revision；新建不接受已有 ID。",
    "properties": {
      "card": {
        "$ref": "#/$defs/CardDraft"
      },
      "provenance": {
        "anyOf": [
          {
            "$ref": "#/$defs/ContentProvenance"
          },
          {
            "type": "null"
          }
        ]
      },
      "publish": {
        "default": false,
        "type": "boolean"
      },
      "report_id": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "card"
    ],
    "type": "object"
  },
  "name": "card_save",
  "title": "Save private card"
}
```

## `card_publish`

| 参数组合 | OAuth 预检权限 |
| --- | --- |
| `省略可选参数` | content:write |

```json
{
  "annotations": {
    "destructiveHint": false,
    "openWorldHint": false,
    "readOnlyHint": false,
    "title": "Publish or withdraw private card"
  },
  "description": "Require observed expected_revision. Publishing only enables learning inside the tenant.",
  "inputSchema": {
    "properties": {
      "card_id": {
        "type": "string"
      },
      "expected_revision": {
        "format": "uint32",
        "minimum": 0,
        "type": "integer"
      },
      "publish": {
        "type": "boolean"
      }
    },
    "required": [
      "card_id",
      "expected_revision",
      "publish"
    ],
    "type": "object"
  },
  "name": "card_publish",
  "title": "Publish or withdraw private card"
}
```

## `card_report`

| 参数组合 | OAuth 预检权限 |
| --- | --- |
| `省略可选参数` | content:read + feedback:write |

```json
{
  "annotations": {
    "destructiveHint": false,
    "openWorldHint": false,
    "readOnlyHint": false,
    "title": "Report a revision"
  },
  "description": "Report the observed revision; references are unverified claims.",
  "inputSchema": {
    "properties": {
      "card_id": {
        "type": "string"
      },
      "observed_revision": {
        "format": "uint32",
        "minimum": 0,
        "type": "integer"
      },
      "sources": {
        "default": [],
        "items": {
          "type": "string"
        },
        "type": "array"
      },
      "text": {
        "type": "string"
      }
    },
    "required": [
      "card_id",
      "observed_revision",
      "text"
    ],
    "type": "object"
  },
  "name": "card_report",
  "title": "Report a revision"
}
```

## `deck_list`

| 参数组合 | OAuth 预检权限 |
| --- | --- |
| `省略可选参数` | content:read |

```json
{
  "annotations": {
    "destructiveHint": false,
    "openWorldHint": false,
    "readOnlyHint": true,
    "title": "List decks"
  },
  "description": "List all decks of the current tenant with card counts.",
  "inputSchema": {
    "description": "无参数。",
    "type": "object"
  },
  "name": "deck_list",
  "title": "List decks"
}
```

## `deck_create`

| 参数组合 | OAuth 预检权限 |
| --- | --- |
| `省略可选参数` | content:write |

```json
{
  "annotations": {
    "destructiveHint": false,
    "openWorldHint": false,
    "readOnlyHint": false,
    "title": "Create deck"
  },
  "description": "Create a new deck (a themed collection of micro cards).",
  "inputSchema": {
    "description": "新建卡组参数。",
    "properties": {
      "description": {
        "default": "",
        "description": "描述。",
        "type": "string"
      },
      "language": {
        "description": "BCP-47 语言标签，例如 `en-US`。",
        "type": "string"
      },
      "tags": {
        "default": [],
        "items": {
          "type": "string"
        },
        "type": "array"
      },
      "title": {
        "description": "卡组标题。",
        "type": "string"
      }
    },
    "required": [
      "title",
      "language"
    ],
    "type": "object"
  },
  "name": "deck_create",
  "title": "Create deck"
}
```

## `deck_delete`

| 参数组合 | OAuth 预检权限 |
| --- | --- |
| `省略可选参数` | content:write |

```json
{
  "annotations": {
    "destructiveHint": true,
    "openWorldHint": false,
    "readOnlyHint": false,
    "title": "Delete deck"
  },
  "description": "Delete a deck and all of its cards. Irreversible.",
  "inputSchema": {
    "description": "按 ID 引用卡组。",
    "properties": {
      "deck_id": {
        "description": "卡组 ID。",
        "type": "string"
      }
    },
    "required": [
      "deck_id"
    ],
    "type": "object"
  },
  "name": "deck_delete",
  "title": "Delete deck"
}
```

## `card_list`

| 参数组合 | OAuth 预检权限 |
| --- | --- |
| `省略可选参数` | content:read |

```json
{
  "annotations": {
    "destructiveHint": false,
    "openWorldHint": false,
    "readOnlyHint": true,
    "title": "List cards"
  },
  "description": "List cards, optionally filtered by deck, with pagination.",
  "inputSchema": {
    "description": "`card_list` 参数。",
    "properties": {
      "deck_id": {
        "default": null,
        "description": "仅列出该卡组的卡片。",
        "type": [
          "string",
          "null"
        ]
      },
      "limit": {
        "default": null,
        "description": "返回数量（1~500，默认 50）。",
        "format": "uint32",
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "offset": {
        "default": null,
        "description": "偏移量。",
        "format": "uint32",
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "name": "card_list",
  "title": "List cards"
}
```

## `card_get`

| 参数组合 | OAuth 预检权限 |
| --- | --- |
| `省略可选参数` | content:read |

```json
{
  "annotations": {
    "destructiveHint": false,
    "openWorldHint": false,
    "readOnlyHint": true,
    "title": "Get card"
  },
  "description": "Fetch a single card including TTS track, word timestamps and BGM binding.",
  "inputSchema": {
    "description": "按 ID 引用卡片。",
    "properties": {
      "card_id": {
        "description": "卡片 ID。",
        "type": "string"
      },
      "expected_revision": {
        "default": null,
        "description": "删除时可选的前置版本。",
        "format": "uint32",
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      }
    },
    "required": [
      "card_id"
    ],
    "type": "object"
  },
  "name": "card_get",
  "title": "Get card"
}
```

## `card_upsert`

| 参数组合 | OAuth 预检权限 |
| --- | --- |
| `省略可选参数` | content:read + content:write + tts:generate |
| `auto_tts=false` | content:write |
| `auto_tts=false, bgm={}` | content:read + content:write |

```json
{
  "annotations": {
    "destructiveHint": false,
    "openWorldHint": false,
    "readOnlyHint": false,
    "title": "Create or update cards"
  },
  "description": "Create or update up to 200 structured micro cards (front/back faces, code snippets, tags). By default synthesizes TTS with word-level timestamps for karaoke subtitles, and can attach BGM in the same call.",
  "inputSchema": {
    "$defs": {
      "AssetRef": {
        "description": "二进制资产引用（音频、图片等）。`sha256` 同时作为客户端磁盘缓存键。",
        "properties": {
          "bytes": {
            "description": "字节数。",
            "format": "uint64",
            "minimum": 0,
            "type": "integer"
          },
          "key": {
            "description": "对象存储内部键，例如 `tenants/<tid>/tts/<sha>.wav`。",
            "type": "string"
          },
          "mime": {
            "description": "MIME 类型，例如 `audio/wav`。",
            "type": "string"
          },
          "sha256": {
            "description": "内容 SHA-256（小写十六进制）。",
            "type": "string"
          },
          "url": {
            "description": "可直接下载的 URL；以 `/` 开头时表示相对于服务端 base URL。",
            "type": "string"
          }
        },
        "required": [
          "key",
          "url",
          "mime",
          "bytes",
          "sha256"
        ],
        "type": "object"
      },
      "BgmAssignment": {
        "description": "BGM 挂载参数。",
        "properties": {
          "base_volume": {
            "default": null,
            "description": "基础音量 0~1，缺省 0.6。",
            "format": "float",
            "type": [
              "number",
              "null"
            ]
          },
          "expected_revisions": {
            "additionalProperties": {
              "format": "uint32",
              "minimum": 0,
              "type": "integer"
            },
            "description": "按目标卡片 ID 指定可选前置版本。",
            "type": "object"
          },
          "policy": {
            "$ref": "#/$defs/BgmPolicy",
            "default": "continue"
          },
          "theme_key": {
            "default": null,
            "description": "主题键；缺省为 `track_id`。",
            "type": [
              "string",
              "null"
            ]
          },
          "track_id": {
            "type": "string"
          }
        },
        "required": [
          "track_id"
        ],
        "type": "object"
      },
      "BgmPolicy": {
        "description": "卡片切换时 BGM 的处理策略。",
        "oneOf": [
          {
            "const": "continue",
            "description": "与上一张卡相同主题时连续播放，不重新开始。",
            "type": "string"
          },
          {
            "const": "switch_on_theme",
            "description": "主题（`theme_key`）变化时交叉淡入淡出切换曲目。",
            "type": "string"
          },
          {
            "const": "silence",
            "description": "本卡静音 BGM。",
            "type": "string"
          }
        ]
      },
      "CardDraft": {
        "description": "卡片草稿：AI Agent / 导入工具提交的结构化卡片。`id` 为空表示新建，否则更新。",
        "properties": {
          "attributes": {
            "additionalProperties": true,
            "default": {},
            "description": "领域自由扩展键值。",
            "type": "object"
          },
          "back": {
            "$ref": "#/$defs/CardFace",
            "default": {
              "blocks": [],
              "title": ""
            }
          },
          "deck_id": {
            "type": "string"
          },
          "ducking": {
            "anyOf": [
              {
                "$ref": "#/$defs/DuckingParams"
              },
              {
                "type": "null"
              }
            ]
          },
          "expected_revision": {
            "description": "更新时可选的前置版本；缺省保留 2.x 的最后写入语义。",
            "format": "uint32",
            "minimum": 0,
            "type": [
              "integer",
              "null"
            ]
          },
          "front": {
            "$ref": "#/$defs/CardFace"
          },
          "id": {
            "type": [
              "string",
              "null"
            ]
          },
          "language": {
            "description": "缺省时继承卡组语言。",
            "type": [
              "string",
              "null"
            ]
          },
          "tags": {
            "default": [],
            "items": {
              "type": "string"
            },
            "type": "array"
          },
          "template": {
            "description": "开放模板标识（如 `\"basic\"`、`\"term\"`、`\"code\"`、`\"formula\"`、`\"qa\"`），缺省时使用 `\"basic\"`。",
            "type": [
              "string",
              "null"
            ]
          },
          "visual": {
            "anyOf": [
              {
                "$ref": "#/$defs/CardVisual"
              },
              {
                "type": "null"
              }
            ]
          }
        },
        "required": [
          "deck_id",
          "front"
        ],
        "type": "object"
      },
      "CardFace": {
        "description": "卡片的某一面。",
        "properties": {
          "blocks": {
            "default": [],
            "description": "内容块，按顺序渲染。",
            "items": {
              "$ref": "#/$defs/ContentBlock"
            },
            "type": "array"
          },
          "subtitle": {
            "description": "副标题：发音 / 拼音 / 年代 / 化学式 / 作者等任意短注释。",
            "type": [
              "string",
              "null"
            ]
          },
          "title": {
            "default": "",
            "description": "主标题（正面通常是要记住的对象或问题；背面可为空）。",
            "type": "string"
          },
          "title_lang": {
            "description": "主标题的独立发音语言。",
            "maxLength": 64,
            "minLength": 1,
            "type": [
              "string",
              "null"
            ]
          },
          "title_pronunciation_audio": {
            "anyOf": [
              {
                "$ref": "#/$defs/AssetRef"
              },
              {
                "type": "null"
              }
            ]
          }
        },
        "type": "object"
      },
      "CardVisual": {
        "description": "卡片视觉主题。",
        "properties": {
          "accent": {
            "description": "强调色（卡拉 OK 高亮色）`#RRGGBB`。",
            "type": "string"
          },
          "background": {
            "description": "背景色 `#RRGGBB`。",
            "type": "string"
          },
          "image": {
            "anyOf": [
              {
                "$ref": "#/$defs/AssetRef"
              },
              {
                "type": "null"
              }
            ]
          }
        },
        "required": [
          "background",
          "accent"
        ],
        "type": "object"
      },
      "ContentBlock": {
        "description": "卡面内容块。以 `type` 字段区分；客户端必须容忍未知的 `type`（跳过或降级为纯文本）。",
        "oneOf": [
          {
            "description": "文本，支持轻量 Markdown（粗体、斜体、行内代码、链接）。",
            "properties": {
              "lang": {
                "maxLength": 64,
                "minLength": 1,
                "type": [
                  "string",
                  "null"
                ]
              },
              "pronunciation_audio": {
                "anyOf": [
                  {
                    "$ref": "#/$defs/AssetRef"
                  },
                  {
                    "type": "null"
                  }
                ]
              },
              "text": {
                "type": "string"
              },
              "type": {
                "const": "text",
                "type": "string"
              }
            },
            "required": [
              "type",
              "text"
            ],
            "type": "object"
          },
          {
            "description": "代码片段。",
            "properties": {
              "highlight_lines": {
                "description": "需要高亮的行号（从 1 开始）。",
                "items": {
                  "format": "uint32",
                  "minimum": 0,
                  "type": "integer"
                },
                "type": "array"
              },
              "language": {
                "description": "语言标识，例如 `rust`、`python`、`sql`。",
                "type": "string"
              },
              "source": {
                "type": "string"
              },
              "type": {
                "const": "code",
                "type": "string"
              }
            },
            "required": [
              "type",
              "language",
              "source"
            ],
            "type": "object"
          },
          {
            "description": "数学 / 化学公式（LaTeX）。",
            "properties": {
              "display": {
                "default": false,
                "description": "是否独立成行展示。",
                "type": "boolean"
              },
              "latex": {
                "type": "string"
              },
              "type": {
                "const": "math",
                "type": "string"
              }
            },
            "required": [
              "type",
              "latex"
            ],
            "type": "object"
          },
          {
            "description": "图片。",
            "properties": {
              "alt": {
                "default": "",
                "description": "替代文本（无障碍 + 图片加载失败时显示）。",
                "type": "string"
              },
              "asset": {
                "$ref": "#/$defs/AssetRef"
              },
              "type": {
                "const": "image",
                "type": "string"
              }
            },
            "required": [
              "type",
              "asset"
            ],
            "type": "object"
          },
          {
            "description": "引用 / 名言。",
            "properties": {
              "lang": {
                "maxLength": 64,
                "minLength": 1,
                "type": [
                  "string",
                  "null"
                ]
              },
              "pronunciation_audio": {
                "anyOf": [
                  {
                    "$ref": "#/$defs/AssetRef"
                  },
                  {
                    "type": "null"
                  }
                ]
              },
              "source": {
                "type": [
                  "string",
                  "null"
                ]
              },
              "text": {
                "type": "string"
              },
              "type": {
                "const": "quote",
                "type": "string"
              }
            },
            "required": [
              "type",
              "text"
            ],
            "type": "object"
          },
          {
            "description": "列表。",
            "properties": {
              "items": {
                "items": {
                  "type": "string"
                },
                "type": "array"
              },
              "ordered": {
                "default": false,
                "type": "boolean"
              },
              "type": {
                "const": "list",
                "type": "string"
              }
            },
            "required": [
              "type",
              "items"
            ],
            "type": "object"
          },
          {
            "description": "表格。",
            "properties": {
              "header": {
                "default": [],
                "items": {
                  "type": "string"
                },
                "type": "array"
              },
              "rows": {
                "items": {
                  "items": {
                    "type": "string"
                  },
                  "type": "array"
                },
                "type": "array"
              },
              "type": {
                "const": "table",
                "type": "string"
              }
            },
            "required": [
              "type",
              "rows"
            ],
            "type": "object"
          },
          {
            "description": "外部链接。",
            "properties": {
              "title": {
                "type": [
                  "string",
                  "null"
                ]
              },
              "type": {
                "const": "link",
                "type": "string"
              },
              "url": {
                "type": "string"
              }
            },
            "required": [
              "type",
              "url"
            ],
            "type": "object"
          }
        ]
      },
      "ContentProvenance": {
        "description": "来源字段均为调用方声明，不表示服务端核实。",
        "properties": {
          "attribution": {
            "default": "",
            "type": "string"
          },
          "method": {
            "default": "",
            "type": "string"
          },
          "provider_claim": {
            "type": [
              "string",
              "null"
            ]
          },
          "rights": {
            "default": "",
            "type": "string"
          },
          "source_generation_claim": {
            "type": [
              "string",
              "null"
            ]
          },
          "source_id": {
            "type": [
              "string",
              "null"
            ]
          },
          "source_id_is_digest": {
            "description": "true 表示 source_id 为原始 UTF-8 身份的 sha256:hex 摘要；缺省为原文。",
            "type": "boolean"
          },
          "source_publication_claim": {
            "type": [
              "string",
              "null"
            ]
          },
          "source_revision": {
            "format": "uint32",
            "minimum": 0,
            "type": [
              "integer",
              "null"
            ]
          },
          "sources": {
            "default": [],
            "items": {
              "type": "string"
            },
            "type": "array"
          }
        },
        "type": "object"
      },
      "DuckCurve": {
        "description": "闪避包络曲线形状。",
        "enum": [
          "linear",
          "ease_out",
          "exponential"
        ],
        "type": "string"
      },
      "DuckingParams": {
        "description": "音频闪避（Audio Ducking）参数：TTS 发声时压低 BGM。",
        "properties": {
          "attack_ms": {
            "description": "压低所用时间（毫秒），规范要求 <= 150。",
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          },
          "curve": {
            "$ref": "#/$defs/DuckCurve",
            "default": "ease_out"
          },
          "duck_ratio": {
            "description": "闪避后 BGM 音量占基础音量的比例，推荐 0.2 ~ 0.3。",
            "format": "float",
            "type": "number"
          },
          "hold_ms": {
            "description": "TTS 结束后保持压低的时间（毫秒），避免词间呼吸导致音量抖动。",
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          },
          "release_ms": {
            "description": "恢复所用时间（毫秒）。",
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          }
        },
        "required": [
          "duck_ratio",
          "attack_ms",
          "hold_ms",
          "release_ms"
        ],
        "type": "object"
      },
      "SynthesizeOptions": {
        "description": "TTS 合成选项。",
        "properties": {
          "engine": {
            "default": null,
            "description": "引擎 ID，缺省使用服务端默认引擎。",
            "type": [
              "string",
              "null"
            ]
          },
          "expected_revisions": {
            "additionalProperties": {
              "format": "uint32",
              "minimum": 0,
              "type": "integer"
            },
            "description": "按卡片 ID 指定合成前版本；未提供时在合成开始读取当前版本。",
            "type": "object"
          },
          "provenance": {
            "anyOf": [
              {
                "$ref": "#/$defs/ContentProvenance"
              },
              {
                "type": "null"
              }
            ]
          },
          "speed": {
            "default": null,
            "description": "语速倍率 0.5~2.0，缺省 1.0。",
            "format": "float",
            "type": [
              "number",
              "null"
            ]
          },
          "text": {
            "default": null,
            "description": "覆盖朗读文本；缺省由卡片正面推导。",
            "type": [
              "string",
              "null"
            ]
          },
          "voice": {
            "default": null,
            "description": "音色，缺省 `default`。",
            "type": [
              "string",
              "null"
            ]
          }
        },
        "type": "object"
      }
    },
    "description": "`card_upsert` 参数。",
    "properties": {
      "auto_tts": {
        "default": null,
        "description": "写入后自动合成 TTS 发音（含逐词时间戳），默认 true。",
        "type": [
          "boolean",
          "null"
        ]
      },
      "bgm": {
        "anyOf": [
          {
            "$ref": "#/$defs/BgmAssignment"
          },
          {
            "type": "null"
          }
        ],
        "default": null,
        "description": "可选：同时挂载 BGM。"
      },
      "cards": {
        "description": "卡片草稿（最多 200 张）；`id` 为空表示新建。",
        "items": {
          "$ref": "#/$defs/CardDraft"
        },
        "type": "array"
      },
      "content_lifecycle": {
        "description": "启用严格草稿命令；媒体使用独立工具，新路径不自动合成。",
        "type": [
          "boolean",
          "null"
        ]
      },
      "publish": {
        "description": "严格路径中显式发布，缺省保存草稿。",
        "type": [
          "boolean",
          "null"
        ]
      },
      "tts": {
        "anyOf": [
          {
            "$ref": "#/$defs/SynthesizeOptions"
          },
          {
            "type": "null"
          }
        ],
        "default": null,
        "description": "TTS 选项。"
      }
    },
    "required": [
      "cards"
    ],
    "type": "object"
  },
  "name": "card_upsert",
  "title": "Create or update cards"
}
```

## `card_delete`

| 参数组合 | OAuth 预检权限 |
| --- | --- |
| `省略可选参数` | content:write |

```json
{
  "annotations": {
    "destructiveHint": true,
    "openWorldHint": false,
    "readOnlyHint": false,
    "title": "Delete card"
  },
  "description": "Delete a single card. Irreversible.",
  "inputSchema": {
    "description": "按 ID 引用卡片。",
    "properties": {
      "card_id": {
        "description": "卡片 ID。",
        "type": "string"
      },
      "expected_revision": {
        "default": null,
        "description": "删除时可选的前置版本。",
        "format": "uint32",
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      }
    },
    "required": [
      "card_id"
    ],
    "type": "object"
  },
  "name": "card_delete",
  "title": "Delete card"
}
```

## `material_slice`

| 参数组合 | OAuth 预检权限 |
| --- | --- |
| `省略可选参数` | content:read |
| `commit=true` | content:read + content:write + tts:generate |
| `commit=true, auto_tts=false` | content:read + content:write |

```json
{
  "annotations": {
    "destructiveHint": false,
    "openWorldHint": false,
    "readOnlyHint": false,
    "title": "Slice learning material"
  },
  "description": "Deterministically slice semi-structured text (term :: definition lines, Q:/A: pairs, Markdown sections with code blocks) into card drafts. Preview by default; set commit=true to save. For complex material, slice it yourself and call card_upsert.",
  "inputSchema": {
    "description": "`material_slice` 参数。",
    "properties": {
      "auto_tts": {
        "default": null,
        "description": "入库后自动合成 TTS，默认 true。",
        "type": [
          "boolean",
          "null"
        ]
      },
      "commit": {
        "default": false,
        "description": "为 true 时直接入库（并按 auto_tts 合成发音），否则只返回草稿预览。",
        "type": "boolean"
      },
      "content_lifecycle": {
        "description": "启用严格草稿命令；媒体使用独立工具，新路径不自动合成。",
        "type": [
          "boolean",
          "null"
        ]
      },
      "deck_id": {
        "description": "目标卡组 ID。",
        "type": "string"
      },
      "max_cards": {
        "default": null,
        "description": "最多切出的卡片数（默认 50，最大 200）。",
        "format": "uint",
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "publish": {
        "description": "严格路径中显式发布，缺省保存草稿。",
        "type": [
          "boolean",
          "null"
        ]
      },
      "text": {
        "description": "原始资料文本。支持 `term :: definition`、`Q:/A:`、Markdown `##` 小节与代码块。",
        "type": "string"
      }
    },
    "required": [
      "deck_id",
      "text"
    ],
    "type": "object"
  },
  "name": "material_slice",
  "title": "Slice learning material"
}
```

## `tts_engines`

| 参数组合 | OAuth 预检权限 |
| --- | --- |
| `省略可选参数` | media:read |

```json
{
  "annotations": {
    "destructiveHint": false,
    "openWorldHint": false,
    "readOnlyHint": true,
    "title": "List TTS engines"
  },
  "description": "List available TTS engines and voices, plus the default engine.",
  "inputSchema": {
    "description": "无参数。",
    "type": "object"
  },
  "name": "tts_engines",
  "title": "List TTS engines"
}
```

## `tts_submit`

| 参数组合 | OAuth 预检权限 |
| --- | --- |
| `省略可选参数` | content:read + content:write + tts:generate |

```json
{
  "annotations": {
    "destructiveHint": false,
    "openWorldHint": false,
    "readOnlyHint": false,
    "title": "Submit durable pronunciation"
  },
  "description": "Atomically accept 1..=100 targets under a caller request_id. Replay the same command to recover the original mapping; altered commands conflict. Attachments recover after disconnect or restart.",
  "inputSchema": {
    "$defs": {
      "ContentProvenance": {
        "description": "来源字段均为调用方声明，不表示服务端核实。",
        "properties": {
          "attribution": {
            "default": "",
            "type": "string"
          },
          "method": {
            "default": "",
            "type": "string"
          },
          "provider_claim": {
            "type": [
              "string",
              "null"
            ]
          },
          "rights": {
            "default": "",
            "type": "string"
          },
          "source_generation_claim": {
            "type": [
              "string",
              "null"
            ]
          },
          "source_id": {
            "type": [
              "string",
              "null"
            ]
          },
          "source_id_is_digest": {
            "description": "true 表示 source_id 为原始 UTF-8 身份的 sha256:hex 摘要；缺省为原文。",
            "type": "boolean"
          },
          "source_publication_claim": {
            "type": [
              "string",
              "null"
            ]
          },
          "source_revision": {
            "format": "uint32",
            "minimum": 0,
            "type": [
              "integer",
              "null"
            ]
          },
          "sources": {
            "default": [],
            "items": {
              "type": "string"
            },
            "type": "array"
          }
        },
        "type": "object"
      },
      "SynthesizeOptions": {
        "description": "TTS 合成选项。",
        "properties": {
          "engine": {
            "default": null,
            "description": "引擎 ID，缺省使用服务端默认引擎。",
            "type": [
              "string",
              "null"
            ]
          },
          "expected_revisions": {
            "additionalProperties": {
              "format": "uint32",
              "minimum": 0,
              "type": "integer"
            },
            "description": "按卡片 ID 指定合成前版本；未提供时在合成开始读取当前版本。",
            "type": "object"
          },
          "provenance": {
            "anyOf": [
              {
                "$ref": "#/$defs/ContentProvenance"
              },
              {
                "type": "null"
              }
            ]
          },
          "speed": {
            "default": null,
            "description": "语速倍率 0.5~2.0，缺省 1.0。",
            "format": "float",
            "type": [
              "number",
              "null"
            ]
          },
          "text": {
            "default": null,
            "description": "覆盖朗读文本；缺省由卡片正面推导。",
            "type": [
              "string",
              "null"
            ]
          },
          "voice": {
            "default": null,
            "description": "音色，缺省 `default`。",
            "type": [
              "string",
              "null"
            ]
          }
        },
        "type": "object"
      }
    },
    "description": "持久 TTS 提交参数。",
    "properties": {
      "card_ids": {
        "items": {
          "type": "string"
        },
        "type": "array"
      },
      "options": {
        "$ref": "#/$defs/SynthesizeOptions",
        "default": {
          "engine": null,
          "speed": null,
          "text": null,
          "voice": null
        }
      },
      "request_id": {
        "type": "string"
      }
    },
    "required": [
      "request_id",
      "card_ids"
    ],
    "type": "object"
  },
  "name": "tts_submit",
  "title": "Submit durable pronunciation"
}
```

## `tts_submission_status`

| 参数组合 | OAuth 预检权限 |
| --- | --- |
| `省略可选参数` | content:read + content:write + tts:generate |

```json
{
  "annotations": {
    "destructiveHint": false,
    "openWorldHint": false,
    "readOnlyHint": true,
    "title": "Read pronunciation receipts"
  },
  "description": "Read ordered immutable per-target receipts owned by the current caller. Complete means every item has a terminal receipt, including failures.",
  "inputSchema": {
    "description": "仅在当前调用者范围读取回执。",
    "properties": {
      "request_id": {
        "type": "string"
      }
    },
    "required": [
      "request_id"
    ],
    "type": "object"
  },
  "name": "tts_submission_status",
  "title": "Read pronunciation receipts"
}
```

## `tts_synthesize`

| 参数组合 | OAuth 预检权限 |
| --- | --- |
| `省略可选参数` | content:read + content:write + tts:generate |

```json
{
  "annotations": {
    "destructiveHint": false,
    "openWorldHint": false,
    "readOnlyHint": false,
    "title": "Synthesize pronunciation"
  },
  "description": "(Re)generate TTS audio with word-level timestamps for the given cards and attach it. Consumes TTS quota (cached by content hash).",
  "inputSchema": {
    "$defs": {
      "ContentProvenance": {
        "description": "来源字段均为调用方声明，不表示服务端核实。",
        "properties": {
          "attribution": {
            "default": "",
            "type": "string"
          },
          "method": {
            "default": "",
            "type": "string"
          },
          "provider_claim": {
            "type": [
              "string",
              "null"
            ]
          },
          "rights": {
            "default": "",
            "type": "string"
          },
          "source_generation_claim": {
            "type": [
              "string",
              "null"
            ]
          },
          "source_id": {
            "type": [
              "string",
              "null"
            ]
          },
          "source_id_is_digest": {
            "description": "true 表示 source_id 为原始 UTF-8 身份的 sha256:hex 摘要；缺省为原文。",
            "type": "boolean"
          },
          "source_publication_claim": {
            "type": [
              "string",
              "null"
            ]
          },
          "source_revision": {
            "format": "uint32",
            "minimum": 0,
            "type": [
              "integer",
              "null"
            ]
          },
          "sources": {
            "default": [],
            "items": {
              "type": "string"
            },
            "type": "array"
          }
        },
        "type": "object"
      },
      "SynthesizeOptions": {
        "description": "TTS 合成选项。",
        "properties": {
          "engine": {
            "default": null,
            "description": "引擎 ID，缺省使用服务端默认引擎。",
            "type": [
              "string",
              "null"
            ]
          },
          "expected_revisions": {
            "additionalProperties": {
              "format": "uint32",
              "minimum": 0,
              "type": "integer"
            },
            "description": "按卡片 ID 指定合成前版本；未提供时在合成开始读取当前版本。",
            "type": "object"
          },
          "provenance": {
            "anyOf": [
              {
                "$ref": "#/$defs/ContentProvenance"
              },
              {
                "type": "null"
              }
            ]
          },
          "speed": {
            "default": null,
            "description": "语速倍率 0.5~2.0，缺省 1.0。",
            "format": "float",
            "type": [
              "number",
              "null"
            ]
          },
          "text": {
            "default": null,
            "description": "覆盖朗读文本；缺省由卡片正面推导。",
            "type": [
              "string",
              "null"
            ]
          },
          "voice": {
            "default": null,
            "description": "音色，缺省 `default`。",
            "type": [
              "string",
              "null"
            ]
          }
        },
        "type": "object"
      }
    },
    "description": "`tts_synthesize` 参数。",
    "properties": {
      "card_ids": {
        "description": "需要（重新）合成发音的卡片 ID 列表（最多 100）。",
        "items": {
          "type": "string"
        },
        "type": "array"
      },
      "options": {
        "$ref": "#/$defs/SynthesizeOptions",
        "default": {
          "engine": null,
          "speed": null,
          "text": null,
          "voice": null
        },
        "description": "合成选项。"
      }
    },
    "required": [
      "card_ids"
    ],
    "type": "object"
  },
  "name": "tts_synthesize",
  "title": "Synthesize pronunciation"
}
```

## `bgm_list`

| 参数组合 | OAuth 预检权限 |
| --- | --- |
| `省略可选参数` | media:read |

```json
{
  "annotations": {
    "destructiveHint": false,
    "openWorldHint": false,
    "readOnlyHint": true,
    "title": "List BGM"
  },
  "description": "List background music tracks available to the tenant (shared + private).",
  "inputSchema": {
    "description": "无参数。",
    "type": "object"
  },
  "name": "bgm_list",
  "title": "List BGM"
}
```

## `bgm_match`

| 参数组合 | OAuth 预检权限 |
| --- | --- |
| `省略可选参数` | media:read |

```json
{
  "annotations": {
    "destructiveHint": false,
    "openWorldHint": false,
    "readOnlyHint": true,
    "title": "Match BGM"
  },
  "description": "Rank BGM tracks by mood tags, energy (0-1) and BPM.",
  "inputSchema": {
    "description": "BGM 匹配需求。",
    "properties": {
      "bpm": {
        "default": null,
        "description": "期望 BPM。",
        "format": "uint16",
        "maximum": 65535,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "energy": {
        "default": null,
        "description": "期望能量 0~1。",
        "format": "float",
        "type": [
          "number",
          "null"
        ]
      },
      "limit": {
        "default": null,
        "description": "返回数量，缺省 5。",
        "format": "uint",
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "moods": {
        "default": [],
        "description": "期望情绪标签，例如 `[\"focus\", \"calm\"]`。",
        "items": {
          "type": "string"
        },
        "type": "array"
      }
    },
    "type": "object"
  },
  "name": "bgm_match",
  "title": "Match BGM"
}
```

## `bgm_assign`

| 参数组合 | OAuth 预检权限 |
| --- | --- |
| `省略可选参数` | content:read + content:write |

```json
{
  "annotations": {
    "destructiveHint": false,
    "openWorldHint": false,
    "readOnlyHint": false,
    "title": "Assign BGM"
  },
  "description": "Attach a BGM track to cards or a whole deck, with switching policy (continue | switch_on_theme | silence), theme key and base volume. Ducking under TTS is handled by the app.",
  "inputSchema": {
    "$defs": {
      "BgmAssignment": {
        "description": "BGM 挂载参数。",
        "properties": {
          "base_volume": {
            "default": null,
            "description": "基础音量 0~1，缺省 0.6。",
            "format": "float",
            "type": [
              "number",
              "null"
            ]
          },
          "expected_revisions": {
            "additionalProperties": {
              "format": "uint32",
              "minimum": 0,
              "type": "integer"
            },
            "description": "按目标卡片 ID 指定可选前置版本。",
            "type": "object"
          },
          "policy": {
            "$ref": "#/$defs/BgmPolicy",
            "default": "continue"
          },
          "theme_key": {
            "default": null,
            "description": "主题键；缺省为 `track_id`。",
            "type": [
              "string",
              "null"
            ]
          },
          "track_id": {
            "type": "string"
          }
        },
        "required": [
          "track_id"
        ],
        "type": "object"
      },
      "BgmPolicy": {
        "description": "卡片切换时 BGM 的处理策略。",
        "oneOf": [
          {
            "const": "continue",
            "description": "与上一张卡相同主题时连续播放，不重新开始。",
            "type": "string"
          },
          {
            "const": "switch_on_theme",
            "description": "主题（`theme_key`）变化时交叉淡入淡出切换曲目。",
            "type": "string"
          },
          {
            "const": "silence",
            "description": "本卡静音 BGM。",
            "type": "string"
          }
        ]
      }
    },
    "description": "`bgm_assign` 参数。",
    "properties": {
      "assignment": {
        "$ref": "#/$defs/BgmAssignment",
        "description": "挂载参数。"
      },
      "card_ids": {
        "default": [],
        "description": "目标卡片 ID 列表；与 deck_id 二选一。",
        "items": {
          "type": "string"
        },
        "type": "array"
      },
      "deck_id": {
        "default": null,
        "description": "挂载到整个卡组的所有卡片。",
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "assignment"
    ],
    "type": "object"
  },
  "name": "bgm_assign",
  "title": "Assign BGM"
}
```

## `bgm_generate`

| 参数组合 | OAuth 预检权限 |
| --- | --- |
| `省略可选参数` | media:write |

```json
{
  "annotations": {
    "destructiveHint": false,
    "openWorldHint": false,
    "readOnlyHint": false,
    "title": "Generate BGM"
  },
  "description": "Generate a royalty-free seamless 30s synth pad and add it to the tenant library.",
  "inputSchema": {
    "description": "`bgm_generate` 参数。",
    "properties": {
      "bpm": {
        "default": null,
        "description": "BPM 50~180（默认 90）。",
        "format": "uint16",
        "maximum": 65535,
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "energy": {
        "default": null,
        "description": "能量 0~1（默认 0.4）。",
        "format": "float",
        "type": [
          "number",
          "null"
        ]
      },
      "expected_revision": {
        "default": null,
        "description": "已有曲目元数据的可选前置版本。",
        "format": "uint32",
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "moods": {
        "default": [],
        "description": "情绪标签，例如 `[\"focus\"]`。",
        "items": {
          "type": "string"
        },
        "type": "array"
      },
      "title": {
        "description": "曲目标题。",
        "type": "string"
      }
    },
    "required": [
      "title"
    ],
    "type": "object"
  },
  "name": "bgm_generate",
  "title": "Generate BGM"
}
```

## `bgm_clip`

| 参数组合 | OAuth 预检权限 |
| --- | --- |
| `省略可选参数` | media:read + media:write |

```json
{
  "annotations": {
    "destructiveHint": false,
    "openWorldHint": false,
    "readOnlyHint": false,
    "title": "Clip BGM frames"
  },
  "description": "Materialize one integer PCM frame range as the complete loop; inherit source rights.",
  "inputSchema": {
    "description": "完整物化源帧范围，不支持独立 intro/outro 或子循环。",
    "properties": {
      "end_frame": {
        "format": "uint32",
        "minimum": 0,
        "type": "integer"
      },
      "request_id": {
        "type": "string"
      },
      "start_frame": {
        "format": "uint32",
        "minimum": 0,
        "type": "integer"
      },
      "title": {
        "type": [
          "string",
          "null"
        ]
      },
      "track_id": {
        "type": "string"
      }
    },
    "required": [
      "request_id",
      "track_id",
      "start_frame",
      "end_frame"
    ],
    "type": "object"
  },
  "name": "bgm_clip",
  "title": "Clip BGM frames"
}
```

## `bgm_upload`

| 参数组合 | OAuth 预检权限 |
| --- | --- |
| `省略可选参数` | media:write |

```json
{
  "annotations": {
    "destructiveHint": false,
    "openWorldHint": false,
    "readOnlyHint": false,
    "title": "Upload BGM"
  },
  "description": "Upload a licensed PCM WAV track (base64, <= 10 MiB) to the tenant library.",
  "inputSchema": {
    "$defs": {
      "ContentProvenance": {
        "description": "来源字段均为调用方声明，不表示服务端核实。",
        "properties": {
          "attribution": {
            "default": "",
            "type": "string"
          },
          "method": {
            "default": "",
            "type": "string"
          },
          "provider_claim": {
            "type": [
              "string",
              "null"
            ]
          },
          "rights": {
            "default": "",
            "type": "string"
          },
          "source_generation_claim": {
            "type": [
              "string",
              "null"
            ]
          },
          "source_id": {
            "type": [
              "string",
              "null"
            ]
          },
          "source_id_is_digest": {
            "description": "true 表示 source_id 为原始 UTF-8 身份的 sha256:hex 摘要；缺省为原文。",
            "type": "boolean"
          },
          "source_publication_claim": {
            "type": [
              "string",
              "null"
            ]
          },
          "source_revision": {
            "format": "uint32",
            "minimum": 0,
            "type": [
              "integer",
              "null"
            ]
          },
          "sources": {
            "default": [],
            "items": {
              "type": "string"
            },
            "type": "array"
          }
        },
        "type": "object"
      }
    },
    "description": "`bgm_upload` 参数。",
    "properties": {
      "audio_base64": {
        "description": "base64 编码的 PCM WAV（≤ 10 MiB）。",
        "type": "string"
      },
      "bpm": {
        "description": "BPM。",
        "format": "uint16",
        "maximum": 65535,
        "minimum": 0,
        "type": "integer"
      },
      "energy": {
        "description": "能量 0~1。",
        "format": "float",
        "type": "number"
      },
      "expected_revision": {
        "default": null,
        "description": "同摘要曲目元数据的可选前置版本。",
        "format": "uint32",
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "license": {
        "description": "授权声明，例如 `CC0`、`CC-BY-4.0 by Alice`。",
        "type": "string"
      },
      "moods": {
        "default": [],
        "description": "情绪标签。",
        "items": {
          "type": "string"
        },
        "type": "array"
      },
      "provenance": {
        "anyOf": [
          {
            "$ref": "#/$defs/ContentProvenance"
          },
          {
            "type": "null"
          }
        ],
        "default": null
      },
      "title": {
        "description": "曲目标题。",
        "type": "string"
      }
    },
    "required": [
      "title",
      "energy",
      "bpm",
      "audio_base64",
      "license"
    ],
    "type": "object"
  },
  "name": "bgm_upload",
  "title": "Upload BGM"
}
```

## `feed_preview`

| 参数组合 | OAuth 预检权限 |
| --- | --- |
| `省略可选参数` | feed:read |

```json
{
  "annotations": {
    "destructiveHint": false,
    "openWorldHint": false,
    "readOnlyHint": true,
    "title": "Preview feed"
  },
  "description": "Preview what the learner's infinite feed would serve next, including reasons (due/new/reinforce/surprise) and the prefetch manifest.",
  "inputSchema": {
    "description": "`feed_preview` 参数。",
    "properties": {
      "deck_id": {
        "default": null,
        "description": "仅预览指定卡组。",
        "type": [
          "string",
          "null"
        ]
      },
      "limit": {
        "default": null,
        "description": "预览条数（默认 10）。",
        "format": "uint32",
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "name": "feed_preview",
  "title": "Preview feed"
}
```

## `learning_stats`

| 参数组合 | OAuth 预检权限 |
| --- | --- |
| `省略可选参数` | feed:read |

```json
{
  "annotations": {
    "destructiveHint": false,
    "openWorldHint": false,
    "readOnlyHint": true,
    "title": "Learning stats"
  },
  "description": "Aggregate learning statistics for all decks or one deck: total/seen/due/starred cards and average retrievability.",
  "inputSchema": {
    "description": "`learning_stats` 参数。",
    "properties": {
      "deck_id": {
        "default": null,
        "description": "只统计此卡组；为空时统计全部卡组。",
        "type": [
          "string",
          "null"
        ]
      },
      "utc_offset_minutes": {
        "default": null,
        "description": "学习者所在时区相对 UTC 的分钟数，-840–840；提供后到期数按学习日计算，与 App 一致。",
        "format": "int32",
        "type": [
          "integer",
          "null"
        ]
      }
    },
    "type": "object"
  },
  "name": "learning_stats",
  "title": "Learning stats"
}
```

## `explanation_reconcile`

| 参数组合 | OAuth 预检权限 |
| --- | --- |
| `省略可选参数` | billing:manage + content:read |

```json
{
  "annotations": {
    "destructiveHint": false,
    "openWorldHint": false,
    "readOnlyHint": false,
    "title": "Reconcile explanation"
  },
  "description": "Settle original explanation accounting against verified usage or affirmative no-charge evidence. Requires billing:manage.",
  "inputSchema": {
    "$defs": {
      "ExplainReconcileRequest": {
        "description": "管理员核账只能提供一类已核验的数字或未收费证明摘要。",
        "properties": {
          "input_tokens": {
            "format": "int64",
            "type": [
              "integer",
              "null"
            ]
          },
          "not_charged_reference_sha256": {
            "type": [
              "string",
              "null"
            ]
          },
          "output_tokens": {
            "format": "int64",
            "type": [
              "integer",
              "null"
            ]
          }
        },
        "type": "object"
      }
    },
    "description": "核账只接受明确的结构化证据，不保存任意提供者原文。",
    "properties": {
      "evidence": {
        "$ref": "#/$defs/ExplainReconcileRequest"
      },
      "request_id": {
        "type": "string"
      }
    },
    "required": [
      "request_id",
      "evidence"
    ],
    "type": "object"
  },
  "name": "explanation_reconcile",
  "title": "Reconcile explanation"
}
```

## `explanation_lookup`

| 参数组合 | OAuth 预检权限 |
| --- | --- |
| `省略可选参数` | content:read |

```json
{
  "annotations": {
    "destructiveHint": false,
    "openWorldHint": false,
    "readOnlyHint": true,
    "title": "Explanation disposition"
  },
  "description": "Look up a durable explanation request without executing the provider.",
  "inputSchema": {
    "description": "解释回执只查当前主体的原始身份。",
    "properties": {
      "request_id": {
        "type": "string"
      }
    },
    "required": [
      "request_id"
    ],
    "type": "object"
  },
  "name": "explanation_lookup",
  "title": "Explanation disposition"
}
```

## `card_explain`

| 参数组合 | OAuth 预检权限 |
| --- | --- |
| `省略可选参数` | content:read |

```json
{
  "annotations": {
    "destructiveHint": false,
    "openWorldHint": false,
    "readOnlyHint": false,
    "title": "Explain card"
  },
  "description": "Generate a deep explanation (summary, key points, analogy, and follow-up questions) for a card, optionally answering a specific learner question.",
  "inputSchema": {
    "$defs": {
      "ExplainTask": {
        "description": "服务端可执行的学习任务，共用解释的同意、预算与请求身份。",
        "oneOf": [
          {
            "const": "more_examples",
            "description": "用卡片中的词或句型给出更多例句，例句放在 `key_points`。",
            "type": "string"
          },
          {
            "const": "check_sentence",
            "description": "检查 `question` 中学习者写的句子，修改建议放在 `key_points`。",
            "type": "string"
          }
        ]
      }
    },
    "description": "`card_explain` 参数。",
    "properties": {
      "card_id": {
        "description": "卡片 ID。",
        "type": "string"
      },
      "locale": {
        "default": null,
        "description": "期望输出语言（BCP-47，如 `zh-CN` 或 `en-US`）。",
        "type": [
          "string",
          "null"
        ]
      },
      "question": {
        "default": null,
        "description": "可选追问问题；为空时生成卡片的默认深度解析与类比。",
        "type": [
          "string",
          "null"
        ]
      },
      "request_id": {
        "default": null,
        "description": "付费执行的持久身份，缺省只返回本地解析。",
        "type": [
          "string",
          "null"
        ]
      },
      "task": {
        "anyOf": [
          {
            "$ref": "#/$defs/ExplainTask"
          },
          {
            "type": "null"
          }
        ],
        "default": null,
        "description": "学习任务；为空时解释卡片。检查句子时把句子放在 `question`。"
      }
    },
    "required": [
      "card_id"
    ],
    "type": "object"
  },
  "name": "card_explain",
  "title": "Explain card"
}
```

## `deck_export_portable`

| 参数组合 | OAuth 预检权限 |
| --- | --- |
| `省略可选参数` | content:read |

```json
{
  "annotations": {
    "destructiveHint": false,
    "openWorldHint": false,
    "readOnlyHint": true,
    "title": "Export portable deck"
  },
  "description": "Export bounded self-contained DeckPack 2.0 including media.",
  "inputSchema": {
    "description": "便携卡组导出参数。",
    "properties": {
      "deck_id": {
        "description": "卡组 ID。",
        "type": "string"
      },
      "exclude_archived": {
        "default": false,
        "description": "在应用卡数及字节预算前排除归档卡。默认保留归档卡。",
        "type": "boolean"
      }
    },
    "required": [
      "deck_id"
    ],
    "type": "object"
  },
  "name": "deck_export_portable",
  "title": "Export portable deck"
}
```

## `deck_import_portable`

| 参数组合 | OAuth 预检权限 |
| --- | --- |
| `省略可选参数` | content:write |

```json
{
  "annotations": {
    "destructiveHint": false,
    "openWorldHint": false,
    "readOnlyHint": false,
    "title": "Import portable deck"
  },
  "description": "Import embedded media atomically without TTS generation.",
  "inputSchema": {
    "$defs": {
      "AlignmentQuality": {
        "description": "native 仅说明边界由提供者返回，不构成精度认证。",
        "enum": [
          "native",
          "estimated",
          "unknown"
        ],
        "type": "string"
      },
      "AssetRef": {
        "description": "二进制资产引用（音频、图片等）。`sha256` 同时作为客户端磁盘缓存键。",
        "properties": {
          "bytes": {
            "description": "字节数。",
            "format": "uint64",
            "minimum": 0,
            "type": "integer"
          },
          "key": {
            "description": "对象存储内部键，例如 `tenants/<tid>/tts/<sha>.wav`。",
            "type": "string"
          },
          "mime": {
            "description": "MIME 类型，例如 `audio/wav`。",
            "type": "string"
          },
          "sha256": {
            "description": "内容 SHA-256（小写十六进制）。",
            "type": "string"
          },
          "url": {
            "description": "可直接下载的 URL；以 `/` 开头时表示相对于服务端 base URL。",
            "type": "string"
          }
        },
        "required": [
          "key",
          "url",
          "mime",
          "bytes",
          "sha256"
        ],
        "type": "object"
      },
      "AudioKind": {
        "enum": [
          "speech",
          "demo",
          "unknown"
        ],
        "type": "string"
      },
      "BgmBinding": {
        "description": "卡片上挂载的 BGM。",
        "properties": {
          "base_volume": {
            "description": "BGM 基础音量 0.0 ~ 1.0（闪避前）。",
            "format": "float",
            "type": "number"
          },
          "policy": {
            "$ref": "#/$defs/BgmPolicy",
            "default": "continue"
          },
          "theme_key": {
            "description": "主题键：相同主题键的连续卡片共享同一条 BGM 而不重启。",
            "type": "string"
          },
          "track": {
            "$ref": "#/$defs/BgmTrack"
          }
        },
        "required": [
          "track",
          "theme_key",
          "base_volume"
        ],
        "type": "object"
      },
      "BgmPolicy": {
        "description": "卡片切换时 BGM 的处理策略。",
        "oneOf": [
          {
            "const": "continue",
            "description": "与上一张卡相同主题时连续播放，不重新开始。",
            "type": "string"
          },
          {
            "const": "switch_on_theme",
            "description": "主题（`theme_key`）变化时交叉淡入淡出切换曲目。",
            "type": "string"
          },
          {
            "const": "silence",
            "description": "本卡静音 BGM。",
            "type": "string"
          }
        ]
      },
      "BgmTrack": {
        "description": "背景音乐曲目。",
        "properties": {
          "artist": {
            "type": [
              "string",
              "null"
            ]
          },
          "asset": {
            "$ref": "#/$defs/AssetRef"
          },
          "bpm": {
            "description": "每分钟节拍数。",
            "format": "uint16",
            "maximum": 65535,
            "minimum": 0,
            "type": "integer"
          },
          "duration_ms": {
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          },
          "energy": {
            "description": "能量值 0.0 ~ 1.0。",
            "format": "float",
            "type": "number"
          },
          "id": {
            "type": "string"
          },
          "license": {
            "description": "授权说明，例如 `CC0`、`generated`。",
            "type": "string"
          },
          "loop_end_ms": {
            "default": 0,
            "description": "无缝循环终点（毫秒，0 表示曲目结尾）。",
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          },
          "loop_start_ms": {
            "default": 0,
            "description": "无缝循环起点（毫秒）。",
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          },
          "moods": {
            "default": [],
            "description": "情绪标签，例如 `calm`、`focus`、`upbeat`、`epic`。",
            "items": {
              "type": "string"
            },
            "type": "array"
          },
          "pcm": {
            "anyOf": [
              {
                "$ref": "#/$defs/PcmLoop"
              },
              {
                "type": "null"
              }
            ],
            "description": "输出完整循环及源范围；所有帧坐标均为半开区间。"
          },
          "provenance": {
            "anyOf": [
              {
                "$ref": "#/$defs/ContentProvenance"
              },
              {
                "type": "null"
              }
            ]
          },
          "revision": {
            "default": 1,
            "description": "曲库版本；历史 JSON 缺省为 1，嵌入卡片的曲目保留其挂载时快照。",
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          },
          "title": {
            "type": "string"
          }
        },
        "required": [
          "id",
          "title",
          "asset",
          "duration_ms",
          "bpm",
          "energy",
          "license"
        ],
        "type": "object"
      },
      "Card": {
        "description": "学习微卡片。",
        "properties": {
          "attributes": {
            "additionalProperties": true,
            "description": "领域特有的结构化元数据（任意 JSON 对象）。客户端可渲染为键值标签。",
            "type": "object"
          },
          "back": {
            "$ref": "#/$defs/CardFace"
          },
          "bgm": {
            "anyOf": [
              {
                "$ref": "#/$defs/BgmBinding"
              },
              {
                "type": "null"
              }
            ]
          },
          "content": {
            "anyOf": [
              {
                "$ref": "#/$defs/ContentMetadata"
              },
              {
                "type": "null"
              }
            ]
          },
          "created_at": {
            "format": "date-time",
            "type": "string"
          },
          "deck_id": {
            "type": "string"
          },
          "ducking": {
            "$ref": "#/$defs/DuckingParams",
            "default": {
              "attack_ms": 150,
              "curve": "ease_out",
              "duck_ratio": 0.25,
              "hold_ms": 120,
              "release_ms": 400
            }
          },
          "front": {
            "$ref": "#/$defs/CardFace"
          },
          "id": {
            "type": "string"
          },
          "language": {
            "description": "卡片主语言（BCP-47），决定 TTS 发音语言。",
            "type": "string"
          },
          "revision": {
            "description": "每次内容变化递增，客户端据此失效缓存。",
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          },
          "tags": {
            "default": [],
            "items": {
              "type": "string"
            },
            "type": "array"
          },
          "template": {
            "default": "basic",
            "description": "渲染模板提示（自由字符串），例如 `basic`、`term`、`qa`、`cloze`、`code`、`formula`、`timeline`。\n客户端不认识的模板必须回退到通用布局。",
            "type": "string"
          },
          "tts": {
            "anyOf": [
              {
                "$ref": "#/$defs/TtsTrack"
              },
              {
                "type": "null"
              }
            ]
          },
          "updated_at": {
            "format": "date-time",
            "type": "string"
          },
          "visual": {
            "$ref": "#/$defs/CardVisual",
            "default": {
              "accent": "#FE2C55",
              "background": "#101018"
            }
          }
        },
        "required": [
          "id",
          "deck_id",
          "language",
          "front",
          "back",
          "revision",
          "created_at",
          "updated_at"
        ],
        "type": "object"
      },
      "CardFace": {
        "description": "卡片的某一面。",
        "properties": {
          "blocks": {
            "default": [],
            "description": "内容块，按顺序渲染。",
            "items": {
              "$ref": "#/$defs/ContentBlock"
            },
            "type": "array"
          },
          "subtitle": {
            "description": "副标题：发音 / 拼音 / 年代 / 化学式 / 作者等任意短注释。",
            "type": [
              "string",
              "null"
            ]
          },
          "title": {
            "default": "",
            "description": "主标题（正面通常是要记住的对象或问题；背面可为空）。",
            "type": "string"
          },
          "title_lang": {
            "description": "主标题的独立发音语言。",
            "maxLength": 64,
            "minLength": 1,
            "type": [
              "string",
              "null"
            ]
          },
          "title_pronunciation_audio": {
            "anyOf": [
              {
                "$ref": "#/$defs/AssetRef"
              },
              {
                "type": "null"
              }
            ]
          }
        },
        "type": "object"
      },
      "CardVisual": {
        "description": "卡片视觉主题。",
        "properties": {
          "accent": {
            "description": "强调色（卡拉 OK 高亮色）`#RRGGBB`。",
            "type": "string"
          },
          "background": {
            "description": "背景色 `#RRGGBB`。",
            "type": "string"
          },
          "image": {
            "anyOf": [
              {
                "$ref": "#/$defs/AssetRef"
              },
              {
                "type": "null"
              }
            ]
          }
        },
        "required": [
          "background",
          "accent"
        ],
        "type": "object"
      },
      "CommunityAttributionNotice": {
        "description": "相同署名正文可用于多个来源版本，摘要只对正文计算。",
        "properties": {
          "attribution": {
            "$ref": "#/$defs/PublicAttribution"
          },
          "origins": {
            "items": {
              "$ref": "#/$defs/CommunityFork"
            },
            "type": "array"
          }
        },
        "required": [
          "origins",
          "attribution"
        ],
        "type": "object"
      },
      "CommunityDeckNotice": {
        "description": "便携卡组独立保存所复制的公开版本和对应署名。",
        "properties": {
          "attribution": {
            "$ref": "#/$defs/PublicAttribution"
          },
          "origin": {
            "$ref": "#/$defs/CommunityFork"
          }
        },
        "required": [
          "origin",
          "attribution"
        ],
        "type": "object"
      },
      "CommunityFork": {
        "additionalProperties": false,
        "properties": {
          "public_deck_id": {
            "type": "string"
          },
          "public_version": {
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          }
        },
        "required": [
          "public_deck_id",
          "public_version"
        ],
        "type": "object"
      },
      "CommunityLicense": {
        "enum": [
          "CC-BY-SA-4.0"
        ],
        "type": "string"
      },
      "ContentBlock": {
        "description": "卡面内容块。以 `type` 字段区分；客户端必须容忍未知的 `type`（跳过或降级为纯文本）。",
        "oneOf": [
          {
            "description": "文本，支持轻量 Markdown（粗体、斜体、行内代码、链接）。",
            "properties": {
              "lang": {
                "maxLength": 64,
                "minLength": 1,
                "type": [
                  "string",
                  "null"
                ]
              },
              "pronunciation_audio": {
                "anyOf": [
                  {
                    "$ref": "#/$defs/AssetRef"
                  },
                  {
                    "type": "null"
                  }
                ]
              },
              "text": {
                "type": "string"
              },
              "type": {
                "const": "text",
                "type": "string"
              }
            },
            "required": [
              "type",
              "text"
            ],
            "type": "object"
          },
          {
            "description": "代码片段。",
            "properties": {
              "highlight_lines": {
                "description": "需要高亮的行号（从 1 开始）。",
                "items": {
                  "format": "uint32",
                  "minimum": 0,
                  "type": "integer"
                },
                "type": "array"
              },
              "language": {
                "description": "语言标识，例如 `rust`、`python`、`sql`。",
                "type": "string"
              },
              "source": {
                "type": "string"
              },
              "type": {
                "const": "code",
                "type": "string"
              }
            },
            "required": [
              "type",
              "language",
              "source"
            ],
            "type": "object"
          },
          {
            "description": "数学 / 化学公式（LaTeX）。",
            "properties": {
              "display": {
                "default": false,
                "description": "是否独立成行展示。",
                "type": "boolean"
              },
              "latex": {
                "type": "string"
              },
              "type": {
                "const": "math",
                "type": "string"
              }
            },
            "required": [
              "type",
              "latex"
            ],
            "type": "object"
          },
          {
            "description": "图片。",
            "properties": {
              "alt": {
                "default": "",
                "description": "替代文本（无障碍 + 图片加载失败时显示）。",
                "type": "string"
              },
              "asset": {
                "$ref": "#/$defs/AssetRef"
              },
              "type": {
                "const": "image",
                "type": "string"
              }
            },
            "required": [
              "type",
              "asset"
            ],
            "type": "object"
          },
          {
            "description": "引用 / 名言。",
            "properties": {
              "lang": {
                "maxLength": 64,
                "minLength": 1,
                "type": [
                  "string",
                  "null"
                ]
              },
              "pronunciation_audio": {
                "anyOf": [
                  {
                    "$ref": "#/$defs/AssetRef"
                  },
                  {
                    "type": "null"
                  }
                ]
              },
              "source": {
                "type": [
                  "string",
                  "null"
                ]
              },
              "text": {
                "type": "string"
              },
              "type": {
                "const": "quote",
                "type": "string"
              }
            },
            "required": [
              "type",
              "text"
            ],
            "type": "object"
          },
          {
            "description": "列表。",
            "properties": {
              "items": {
                "items": {
                  "type": "string"
                },
                "type": "array"
              },
              "ordered": {
                "default": false,
                "type": "boolean"
              },
              "type": {
                "const": "list",
                "type": "string"
              }
            },
            "required": [
              "type",
              "items"
            ],
            "type": "object"
          },
          {
            "description": "表格。",
            "properties": {
              "header": {
                "default": [],
                "items": {
                  "type": "string"
                },
                "type": "array"
              },
              "rows": {
                "items": {
                  "items": {
                    "type": "string"
                  },
                  "type": "array"
                },
                "type": "array"
              },
              "type": {
                "const": "table",
                "type": "string"
              }
            },
            "required": [
              "type",
              "rows"
            ],
            "type": "object"
          },
          {
            "description": "外部链接。",
            "properties": {
              "title": {
                "type": [
                  "string",
                  "null"
                ]
              },
              "type": {
                "const": "link",
                "type": "string"
              },
              "url": {
                "type": "string"
              }
            },
            "required": [
              "type",
              "url"
            ],
            "type": "object"
          }
        ]
      },
      "ContentMetadata": {
        "description": "未知状态保留原文；只有精确 published 可进入学习。",
        "properties": {
          "observed_generation": {
            "type": [
              "string",
              "null"
            ]
          },
          "provenance": {
            "$ref": "#/$defs/ContentProvenance",
            "default": {
              "attribution": "",
              "method": "",
              "rights": "",
              "sources": []
            }
          },
          "publication": {
            "type": "string"
          }
        },
        "required": [
          "publication"
        ],
        "type": "object"
      },
      "ContentProvenance": {
        "description": "来源字段均为调用方声明，不表示服务端核实。",
        "properties": {
          "attribution": {
            "default": "",
            "type": "string"
          },
          "method": {
            "default": "",
            "type": "string"
          },
          "provider_claim": {
            "type": [
              "string",
              "null"
            ]
          },
          "rights": {
            "default": "",
            "type": "string"
          },
          "source_generation_claim": {
            "type": [
              "string",
              "null"
            ]
          },
          "source_id": {
            "type": [
              "string",
              "null"
            ]
          },
          "source_id_is_digest": {
            "description": "true 表示 source_id 为原始 UTF-8 身份的 sha256:hex 摘要；缺省为原文。",
            "type": "boolean"
          },
          "source_publication_claim": {
            "type": [
              "string",
              "null"
            ]
          },
          "source_revision": {
            "format": "uint32",
            "minimum": 0,
            "type": [
              "integer",
              "null"
            ]
          },
          "sources": {
            "default": [],
            "items": {
              "type": "string"
            },
            "type": "array"
          }
        },
        "type": "object"
      },
      "Deck": {
        "description": "卡组。",
        "properties": {
          "card_count": {
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          },
          "created_at": {
            "format": "date-time",
            "type": "string"
          },
          "description": {
            "default": "",
            "type": "string"
          },
          "id": {
            "type": "string"
          },
          "language": {
            "type": "string"
          },
          "revision": {
            "format": "uint32",
            "minimum": 0,
            "type": [
              "integer",
              "null"
            ]
          },
          "tags": {
            "default": [],
            "items": {
              "type": "string"
            },
            "type": "array"
          },
          "title": {
            "type": "string"
          }
        },
        "required": [
          "id",
          "title",
          "language",
          "card_count",
          "created_at"
        ],
        "type": "object"
      },
      "DeckPack": {
        "description": "卡组内容包（Deck Pack）：用于一键导出与跨实例导入卡组及卡片元数据。",
        "properties": {
          "cards": {
            "description": "卡组内的卡片列表。",
            "items": {
              "$ref": "#/$defs/Card"
            },
            "type": "array"
          },
          "community_notice": {
            "anyOf": [
              {
                "$ref": "#/$defs/CommunityDeckNotice"
              },
              {
                "type": "null"
              }
            ],
            "description": "卡组级社区来源；删卡或导出空卡组时仍保留完整署名。"
          },
          "community_notices": {
            "additionalProperties": {
              "$ref": "#/$defs/CommunityAttributionNotice"
            },
            "description": "顶层通知之外的逐版署名，以署名正文的 SHA-256 为键。",
            "type": "object"
          },
          "deck": {
            "$ref": "#/$defs/Deck",
            "description": "卡组定义。"
          },
          "exported_at": {
            "description": "导出时间（UTC）。",
            "format": "date-time",
            "type": "string"
          },
          "version": {
            "description": "内容包格式版本（默认 `\"1.0\"`）。",
            "type": "string"
          }
        },
        "required": [
          "version",
          "deck",
          "cards",
          "exported_at"
        ],
        "type": "object"
      },
      "DuckCurve": {
        "description": "闪避包络曲线形状。",
        "enum": [
          "linear",
          "ease_out",
          "exponential"
        ],
        "type": "string"
      },
      "DuckingParams": {
        "description": "音频闪避（Audio Ducking）参数：TTS 发声时压低 BGM。",
        "properties": {
          "attack_ms": {
            "description": "压低所用时间（毫秒），规范要求 <= 150。",
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          },
          "curve": {
            "$ref": "#/$defs/DuckCurve",
            "default": "ease_out"
          },
          "duck_ratio": {
            "description": "闪避后 BGM 音量占基础音量的比例，推荐 0.2 ~ 0.3。",
            "format": "float",
            "type": "number"
          },
          "hold_ms": {
            "description": "TTS 结束后保持压低的时间（毫秒），避免词间呼吸导致音量抖动。",
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          },
          "release_ms": {
            "description": "恢复所用时间（毫秒）。",
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          }
        },
        "required": [
          "duck_ratio",
          "attack_ms",
          "hold_ms",
          "release_ms"
        ],
        "type": "object"
      },
      "PcmLoop": {
        "properties": {
          "bits_per_sample": {
            "format": "uint16",
            "maximum": 65535,
            "minimum": 0,
            "type": "integer"
          },
          "channels": {
            "format": "uint16",
            "maximum": 65535,
            "minimum": 0,
            "type": "integer"
          },
          "frames": {
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          },
          "sample_rate": {
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          },
          "source_end_frame": {
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          },
          "source_sha256": {
            "type": "string"
          },
          "source_start_frame": {
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          }
        },
        "required": [
          "sample_rate",
          "channels",
          "bits_per_sample",
          "frames",
          "source_sha256",
          "source_start_frame",
          "source_end_frame"
        ],
        "type": "object"
      },
      "PortableDeckPack": {
        "description": "嵌入媒体的独立封套；不具有旧 DeckPack 的顶层 deck/cards。",
        "properties": {
          "content": {
            "$ref": "#/$defs/DeckPack"
          },
          "media": {
            "items": {
              "$ref": "#/$defs/PortableMedia"
            },
            "type": "array"
          },
          "version": {
            "type": "string"
          }
        },
        "required": [
          "version",
          "content",
          "media"
        ],
        "type": "object"
      },
      "PortableMedia": {
        "description": "包内标识仅参与内容映射，不能提供存储授权。",
        "properties": {
          "bytes": {
            "format": "uint64",
            "minimum": 0,
            "type": "integer"
          },
          "data_base64": {
            "type": "string"
          },
          "id": {
            "type": "string"
          },
          "mime": {
            "type": "string"
          },
          "sha256": {
            "type": "string"
          }
        },
        "required": [
          "id",
          "mime",
          "bytes",
          "sha256",
          "data_base64"
        ],
        "type": "object"
      },
      "PublicAttribution": {
        "properties": {
          "author": {
            "$ref": "#/$defs/PublicAuthor"
          },
          "credits": {
            "type": "string"
          },
          "license": {
            "$ref": "#/$defs/CommunityLicense"
          },
          "modification_note": {
            "type": "string"
          },
          "rights_statement": {
            "type": "string"
          },
          "source_url": {
            "description": "复制时由来源实例填入的公开分享页；旧副本可能缺少该字段。",
            "type": [
              "string",
              "null"
            ]
          },
          "sources": {
            "items": {
              "type": "string"
            },
            "type": "array"
          }
        },
        "required": [
          "author",
          "license",
          "credits",
          "sources",
          "rights_statement",
          "modification_note"
        ],
        "type": "object"
      },
      "PublicAuthor": {
        "properties": {
          "pseudonym": {
            "type": "string"
          },
          "public_author_id": {
            "type": "string"
          }
        },
        "required": [
          "public_author_id",
          "pseudonym"
        ],
        "type": "object"
      },
      "TtsTrack": {
        "description": "TTS 发音音轨。",
        "properties": {
          "alignment_quality": {
            "anyOf": [
              {
                "$ref": "#/$defs/AlignmentQuality"
              },
              {
                "type": "null"
              }
            ],
            "description": "缺省表示未知，不从引擎或时间戳推断质量。"
          },
          "audio": {
            "$ref": "#/$defs/AssetRef",
            "description": "音频资产。"
          },
          "audio_kind": {
            "anyOf": [
              {
                "$ref": "#/$defs/AudioKind"
              },
              {
                "type": "null"
              }
            ]
          },
          "duration_ms": {
            "description": "音频总时长（毫秒）。",
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          },
          "engine": {
            "description": "生成该音轨的引擎标识，例如 `placeholder`、`espeak-ng`。",
            "type": "string"
          },
          "language": {
            "description": "BCP-47 语言标签，例如 `en-US`、`zh-CN`。",
            "type": "string"
          },
          "provenance": {
            "anyOf": [
              {
                "$ref": "#/$defs/ContentProvenance"
              },
              {
                "type": "null"
              }
            ],
            "description": "沿用内容来源词汇；仅为来源声明，不表示权利核验。"
          },
          "text": {
            "description": "被朗读的原文。",
            "type": "string"
          },
          "voice": {
            "description": "音色 / 发音人标识。",
            "type": "string"
          },
          "words": {
            "description": "逐词时间戳，按 `start_ms` 升序且互不重叠。",
            "items": {
              "$ref": "#/$defs/WordTimestamp"
            },
            "type": "array"
          }
        },
        "required": [
          "audio",
          "text",
          "language",
          "voice",
          "engine",
          "duration_ms",
          "words"
        ],
        "type": "object"
      },
      "WordTimestamp": {
        "description": "逐字（逐词）时间戳，驱动卡拉 OK 高亮。",
        "properties": {
          "char_end": {
            "description": "在 `TtsTrack.text` 中的结束位置（Unicode 标量下标，不含）。",
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          },
          "char_start": {
            "description": "在 `TtsTrack.text` 中的起始位置（Unicode 标量下标，含）。",
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          },
          "end_ms": {
            "description": "结束时间（毫秒，`end_ms >= start_ms`）。",
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          },
          "start_ms": {
            "description": "起始时间（毫秒，相对音频起点）。",
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          },
          "text": {
            "description": "该词的展示文本。",
            "type": "string"
          }
        },
        "required": [
          "text",
          "start_ms",
          "end_ms",
          "char_start",
          "char_end"
        ],
        "type": "object"
      }
    },
    "additionalProperties": false,
    "properties": {
      "pack": {
        "$ref": "#/$defs/PortableDeckPack"
      },
      "request_id": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "pack"
    ],
    "type": "object"
  },
  "name": "deck_import_portable",
  "title": "Import portable deck"
}
```

## `deck_export`

| 参数组合 | OAuth 预检权限 |
| --- | --- |
| `省略可选参数` | content:read |

```json
{
  "annotations": {
    "destructiveHint": false,
    "openWorldHint": false,
    "readOnlyHint": true,
    "title": "Export deck pack"
  },
  "description": "Export legacy DeckPack 1.0 content references; use deck_export_portable for self-contained media.",
  "inputSchema": {
    "description": "按 ID 引用卡组。",
    "properties": {
      "deck_id": {
        "description": "卡组 ID。",
        "type": "string"
      }
    },
    "required": [
      "deck_id"
    ],
    "type": "object"
  },
  "name": "deck_export",
  "title": "Export deck pack"
}
```

## `deck_import_apkg`

| 参数组合 | OAuth 预检权限 |
| --- | --- |
| `省略可选参数` | content:write + media:write |

```json
{
  "annotations": {
    "destructiveHint": false,
    "openWorldHint": false,
    "readOnlyHint": false,
    "title": "Import legacy Anki package"
  },
  "description": "Import an Anki .apkg (base64, <= 10 MiB) into a fresh deck. Requires content:write and media:write for retained images. Audio is omitted with warnings. Each import takes up to 500 cards; for a larger file, call again with part 0, 1, 2 and so on until every card in cards_total is covered. Study progress in the file carries over when the credential has feedback:write.",
  "inputSchema": {
    "properties": {
      "apkg_base64": {
        "type": "string"
      },
      "language": {
        "type": [
          "string",
          "null"
        ]
      },
      "part": {
        "description": "从 0 起的第几部分，每部分 500 张卡片，各成一个卡组；缺省时文件不能超过 500 张（2.43）。",
        "format": "uint32",
        "minimum": 0,
        "type": [
          "integer",
          "null"
        ]
      },
      "request_id": {
        "type": [
          "string",
          "null"
        ]
      },
      "title": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "apkg_base64"
    ],
    "type": "object"
  },
  "name": "deck_import_apkg",
  "title": "Import legacy Anki package"
}
```

## `deck_import_status`

| 参数组合 | OAuth 预检权限 |
| --- | --- |
| `省略可选参数` | content:write |

```json
{
  "annotations": {
    "destructiveHint": false,
    "openWorldHint": false,
    "readOnlyHint": true,
    "title": "Import disposition"
  },
  "description": "Read the original credential-owned import disposition without executing work.",
  "inputSchema": {
    "description": "解释回执只查当前主体的原始身份。",
    "properties": {
      "request_id": {
        "type": "string"
      }
    },
    "required": [
      "request_id"
    ],
    "type": "object"
  },
  "name": "deck_import_status",
  "title": "Import disposition"
}
```

## `deck_import`

| 参数组合 | OAuth 预检权限 |
| --- | --- |
| `省略可选参数` | content:read + content:write + tts:generate |
| `auto_tts=false` | content:write |

```json
{
  "annotations": {
    "destructiveHint": false,
    "openWorldHint": false,
    "readOnlyHint": false,
    "title": "Import deck pack"
  },
  "description": "Import a DeckPack JSON bundle into a new deck and optionally synthesize TTS for all imported cards.",
  "inputSchema": {
    "$defs": {
      "AlignmentQuality": {
        "description": "native 仅说明边界由提供者返回，不构成精度认证。",
        "enum": [
          "native",
          "estimated",
          "unknown"
        ],
        "type": "string"
      },
      "AssetRef": {
        "description": "二进制资产引用（音频、图片等）。`sha256` 同时作为客户端磁盘缓存键。",
        "properties": {
          "bytes": {
            "description": "字节数。",
            "format": "uint64",
            "minimum": 0,
            "type": "integer"
          },
          "key": {
            "description": "对象存储内部键，例如 `tenants/<tid>/tts/<sha>.wav`。",
            "type": "string"
          },
          "mime": {
            "description": "MIME 类型，例如 `audio/wav`。",
            "type": "string"
          },
          "sha256": {
            "description": "内容 SHA-256（小写十六进制）。",
            "type": "string"
          },
          "url": {
            "description": "可直接下载的 URL；以 `/` 开头时表示相对于服务端 base URL。",
            "type": "string"
          }
        },
        "required": [
          "key",
          "url",
          "mime",
          "bytes",
          "sha256"
        ],
        "type": "object"
      },
      "AudioKind": {
        "enum": [
          "speech",
          "demo",
          "unknown"
        ],
        "type": "string"
      },
      "BgmBinding": {
        "description": "卡片上挂载的 BGM。",
        "properties": {
          "base_volume": {
            "description": "BGM 基础音量 0.0 ~ 1.0（闪避前）。",
            "format": "float",
            "type": "number"
          },
          "policy": {
            "$ref": "#/$defs/BgmPolicy",
            "default": "continue"
          },
          "theme_key": {
            "description": "主题键：相同主题键的连续卡片共享同一条 BGM 而不重启。",
            "type": "string"
          },
          "track": {
            "$ref": "#/$defs/BgmTrack"
          }
        },
        "required": [
          "track",
          "theme_key",
          "base_volume"
        ],
        "type": "object"
      },
      "BgmPolicy": {
        "description": "卡片切换时 BGM 的处理策略。",
        "oneOf": [
          {
            "const": "continue",
            "description": "与上一张卡相同主题时连续播放，不重新开始。",
            "type": "string"
          },
          {
            "const": "switch_on_theme",
            "description": "主题（`theme_key`）变化时交叉淡入淡出切换曲目。",
            "type": "string"
          },
          {
            "const": "silence",
            "description": "本卡静音 BGM。",
            "type": "string"
          }
        ]
      },
      "BgmTrack": {
        "description": "背景音乐曲目。",
        "properties": {
          "artist": {
            "type": [
              "string",
              "null"
            ]
          },
          "asset": {
            "$ref": "#/$defs/AssetRef"
          },
          "bpm": {
            "description": "每分钟节拍数。",
            "format": "uint16",
            "maximum": 65535,
            "minimum": 0,
            "type": "integer"
          },
          "duration_ms": {
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          },
          "energy": {
            "description": "能量值 0.0 ~ 1.0。",
            "format": "float",
            "type": "number"
          },
          "id": {
            "type": "string"
          },
          "license": {
            "description": "授权说明，例如 `CC0`、`generated`。",
            "type": "string"
          },
          "loop_end_ms": {
            "default": 0,
            "description": "无缝循环终点（毫秒，0 表示曲目结尾）。",
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          },
          "loop_start_ms": {
            "default": 0,
            "description": "无缝循环起点（毫秒）。",
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          },
          "moods": {
            "default": [],
            "description": "情绪标签，例如 `calm`、`focus`、`upbeat`、`epic`。",
            "items": {
              "type": "string"
            },
            "type": "array"
          },
          "pcm": {
            "anyOf": [
              {
                "$ref": "#/$defs/PcmLoop"
              },
              {
                "type": "null"
              }
            ],
            "description": "输出完整循环及源范围；所有帧坐标均为半开区间。"
          },
          "provenance": {
            "anyOf": [
              {
                "$ref": "#/$defs/ContentProvenance"
              },
              {
                "type": "null"
              }
            ]
          },
          "revision": {
            "default": 1,
            "description": "曲库版本；历史 JSON 缺省为 1，嵌入卡片的曲目保留其挂载时快照。",
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          },
          "title": {
            "type": "string"
          }
        },
        "required": [
          "id",
          "title",
          "asset",
          "duration_ms",
          "bpm",
          "energy",
          "license"
        ],
        "type": "object"
      },
      "Card": {
        "description": "学习微卡片。",
        "properties": {
          "attributes": {
            "additionalProperties": true,
            "description": "领域特有的结构化元数据（任意 JSON 对象）。客户端可渲染为键值标签。",
            "type": "object"
          },
          "back": {
            "$ref": "#/$defs/CardFace"
          },
          "bgm": {
            "anyOf": [
              {
                "$ref": "#/$defs/BgmBinding"
              },
              {
                "type": "null"
              }
            ]
          },
          "content": {
            "anyOf": [
              {
                "$ref": "#/$defs/ContentMetadata"
              },
              {
                "type": "null"
              }
            ]
          },
          "created_at": {
            "format": "date-time",
            "type": "string"
          },
          "deck_id": {
            "type": "string"
          },
          "ducking": {
            "$ref": "#/$defs/DuckingParams",
            "default": {
              "attack_ms": 150,
              "curve": "ease_out",
              "duck_ratio": 0.25,
              "hold_ms": 120,
              "release_ms": 400
            }
          },
          "front": {
            "$ref": "#/$defs/CardFace"
          },
          "id": {
            "type": "string"
          },
          "language": {
            "description": "卡片主语言（BCP-47），决定 TTS 发音语言。",
            "type": "string"
          },
          "revision": {
            "description": "每次内容变化递增，客户端据此失效缓存。",
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          },
          "tags": {
            "default": [],
            "items": {
              "type": "string"
            },
            "type": "array"
          },
          "template": {
            "default": "basic",
            "description": "渲染模板提示（自由字符串），例如 `basic`、`term`、`qa`、`cloze`、`code`、`formula`、`timeline`。\n客户端不认识的模板必须回退到通用布局。",
            "type": "string"
          },
          "tts": {
            "anyOf": [
              {
                "$ref": "#/$defs/TtsTrack"
              },
              {
                "type": "null"
              }
            ]
          },
          "updated_at": {
            "format": "date-time",
            "type": "string"
          },
          "visual": {
            "$ref": "#/$defs/CardVisual",
            "default": {
              "accent": "#FE2C55",
              "background": "#101018"
            }
          }
        },
        "required": [
          "id",
          "deck_id",
          "language",
          "front",
          "back",
          "revision",
          "created_at",
          "updated_at"
        ],
        "type": "object"
      },
      "CardFace": {
        "description": "卡片的某一面。",
        "properties": {
          "blocks": {
            "default": [],
            "description": "内容块，按顺序渲染。",
            "items": {
              "$ref": "#/$defs/ContentBlock"
            },
            "type": "array"
          },
          "subtitle": {
            "description": "副标题：发音 / 拼音 / 年代 / 化学式 / 作者等任意短注释。",
            "type": [
              "string",
              "null"
            ]
          },
          "title": {
            "default": "",
            "description": "主标题（正面通常是要记住的对象或问题；背面可为空）。",
            "type": "string"
          },
          "title_lang": {
            "description": "主标题的独立发音语言。",
            "maxLength": 64,
            "minLength": 1,
            "type": [
              "string",
              "null"
            ]
          },
          "title_pronunciation_audio": {
            "anyOf": [
              {
                "$ref": "#/$defs/AssetRef"
              },
              {
                "type": "null"
              }
            ]
          }
        },
        "type": "object"
      },
      "CardVisual": {
        "description": "卡片视觉主题。",
        "properties": {
          "accent": {
            "description": "强调色（卡拉 OK 高亮色）`#RRGGBB`。",
            "type": "string"
          },
          "background": {
            "description": "背景色 `#RRGGBB`。",
            "type": "string"
          },
          "image": {
            "anyOf": [
              {
                "$ref": "#/$defs/AssetRef"
              },
              {
                "type": "null"
              }
            ]
          }
        },
        "required": [
          "background",
          "accent"
        ],
        "type": "object"
      },
      "CommunityAttributionNotice": {
        "description": "相同署名正文可用于多个来源版本，摘要只对正文计算。",
        "properties": {
          "attribution": {
            "$ref": "#/$defs/PublicAttribution"
          },
          "origins": {
            "items": {
              "$ref": "#/$defs/CommunityFork"
            },
            "type": "array"
          }
        },
        "required": [
          "origins",
          "attribution"
        ],
        "type": "object"
      },
      "CommunityDeckNotice": {
        "description": "便携卡组独立保存所复制的公开版本和对应署名。",
        "properties": {
          "attribution": {
            "$ref": "#/$defs/PublicAttribution"
          },
          "origin": {
            "$ref": "#/$defs/CommunityFork"
          }
        },
        "required": [
          "origin",
          "attribution"
        ],
        "type": "object"
      },
      "CommunityFork": {
        "additionalProperties": false,
        "properties": {
          "public_deck_id": {
            "type": "string"
          },
          "public_version": {
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          }
        },
        "required": [
          "public_deck_id",
          "public_version"
        ],
        "type": "object"
      },
      "CommunityLicense": {
        "enum": [
          "CC-BY-SA-4.0"
        ],
        "type": "string"
      },
      "ContentBlock": {
        "description": "卡面内容块。以 `type` 字段区分；客户端必须容忍未知的 `type`（跳过或降级为纯文本）。",
        "oneOf": [
          {
            "description": "文本，支持轻量 Markdown（粗体、斜体、行内代码、链接）。",
            "properties": {
              "lang": {
                "maxLength": 64,
                "minLength": 1,
                "type": [
                  "string",
                  "null"
                ]
              },
              "pronunciation_audio": {
                "anyOf": [
                  {
                    "$ref": "#/$defs/AssetRef"
                  },
                  {
                    "type": "null"
                  }
                ]
              },
              "text": {
                "type": "string"
              },
              "type": {
                "const": "text",
                "type": "string"
              }
            },
            "required": [
              "type",
              "text"
            ],
            "type": "object"
          },
          {
            "description": "代码片段。",
            "properties": {
              "highlight_lines": {
                "description": "需要高亮的行号（从 1 开始）。",
                "items": {
                  "format": "uint32",
                  "minimum": 0,
                  "type": "integer"
                },
                "type": "array"
              },
              "language": {
                "description": "语言标识，例如 `rust`、`python`、`sql`。",
                "type": "string"
              },
              "source": {
                "type": "string"
              },
              "type": {
                "const": "code",
                "type": "string"
              }
            },
            "required": [
              "type",
              "language",
              "source"
            ],
            "type": "object"
          },
          {
            "description": "数学 / 化学公式（LaTeX）。",
            "properties": {
              "display": {
                "default": false,
                "description": "是否独立成行展示。",
                "type": "boolean"
              },
              "latex": {
                "type": "string"
              },
              "type": {
                "const": "math",
                "type": "string"
              }
            },
            "required": [
              "type",
              "latex"
            ],
            "type": "object"
          },
          {
            "description": "图片。",
            "properties": {
              "alt": {
                "default": "",
                "description": "替代文本（无障碍 + 图片加载失败时显示）。",
                "type": "string"
              },
              "asset": {
                "$ref": "#/$defs/AssetRef"
              },
              "type": {
                "const": "image",
                "type": "string"
              }
            },
            "required": [
              "type",
              "asset"
            ],
            "type": "object"
          },
          {
            "description": "引用 / 名言。",
            "properties": {
              "lang": {
                "maxLength": 64,
                "minLength": 1,
                "type": [
                  "string",
                  "null"
                ]
              },
              "pronunciation_audio": {
                "anyOf": [
                  {
                    "$ref": "#/$defs/AssetRef"
                  },
                  {
                    "type": "null"
                  }
                ]
              },
              "source": {
                "type": [
                  "string",
                  "null"
                ]
              },
              "text": {
                "type": "string"
              },
              "type": {
                "const": "quote",
                "type": "string"
              }
            },
            "required": [
              "type",
              "text"
            ],
            "type": "object"
          },
          {
            "description": "列表。",
            "properties": {
              "items": {
                "items": {
                  "type": "string"
                },
                "type": "array"
              },
              "ordered": {
                "default": false,
                "type": "boolean"
              },
              "type": {
                "const": "list",
                "type": "string"
              }
            },
            "required": [
              "type",
              "items"
            ],
            "type": "object"
          },
          {
            "description": "表格。",
            "properties": {
              "header": {
                "default": [],
                "items": {
                  "type": "string"
                },
                "type": "array"
              },
              "rows": {
                "items": {
                  "items": {
                    "type": "string"
                  },
                  "type": "array"
                },
                "type": "array"
              },
              "type": {
                "const": "table",
                "type": "string"
              }
            },
            "required": [
              "type",
              "rows"
            ],
            "type": "object"
          },
          {
            "description": "外部链接。",
            "properties": {
              "title": {
                "type": [
                  "string",
                  "null"
                ]
              },
              "type": {
                "const": "link",
                "type": "string"
              },
              "url": {
                "type": "string"
              }
            },
            "required": [
              "type",
              "url"
            ],
            "type": "object"
          }
        ]
      },
      "ContentMetadata": {
        "description": "未知状态保留原文；只有精确 published 可进入学习。",
        "properties": {
          "observed_generation": {
            "type": [
              "string",
              "null"
            ]
          },
          "provenance": {
            "$ref": "#/$defs/ContentProvenance",
            "default": {
              "attribution": "",
              "method": "",
              "rights": "",
              "sources": []
            }
          },
          "publication": {
            "type": "string"
          }
        },
        "required": [
          "publication"
        ],
        "type": "object"
      },
      "ContentProvenance": {
        "description": "来源字段均为调用方声明，不表示服务端核实。",
        "properties": {
          "attribution": {
            "default": "",
            "type": "string"
          },
          "method": {
            "default": "",
            "type": "string"
          },
          "provider_claim": {
            "type": [
              "string",
              "null"
            ]
          },
          "rights": {
            "default": "",
            "type": "string"
          },
          "source_generation_claim": {
            "type": [
              "string",
              "null"
            ]
          },
          "source_id": {
            "type": [
              "string",
              "null"
            ]
          },
          "source_id_is_digest": {
            "description": "true 表示 source_id 为原始 UTF-8 身份的 sha256:hex 摘要；缺省为原文。",
            "type": "boolean"
          },
          "source_publication_claim": {
            "type": [
              "string",
              "null"
            ]
          },
          "source_revision": {
            "format": "uint32",
            "minimum": 0,
            "type": [
              "integer",
              "null"
            ]
          },
          "sources": {
            "default": [],
            "items": {
              "type": "string"
            },
            "type": "array"
          }
        },
        "type": "object"
      },
      "Deck": {
        "description": "卡组。",
        "properties": {
          "card_count": {
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          },
          "created_at": {
            "format": "date-time",
            "type": "string"
          },
          "description": {
            "default": "",
            "type": "string"
          },
          "id": {
            "type": "string"
          },
          "language": {
            "type": "string"
          },
          "revision": {
            "format": "uint32",
            "minimum": 0,
            "type": [
              "integer",
              "null"
            ]
          },
          "tags": {
            "default": [],
            "items": {
              "type": "string"
            },
            "type": "array"
          },
          "title": {
            "type": "string"
          }
        },
        "required": [
          "id",
          "title",
          "language",
          "card_count",
          "created_at"
        ],
        "type": "object"
      },
      "DeckPack": {
        "description": "卡组内容包（Deck Pack）：用于一键导出与跨实例导入卡组及卡片元数据。",
        "properties": {
          "cards": {
            "description": "卡组内的卡片列表。",
            "items": {
              "$ref": "#/$defs/Card"
            },
            "type": "array"
          },
          "community_notice": {
            "anyOf": [
              {
                "$ref": "#/$defs/CommunityDeckNotice"
              },
              {
                "type": "null"
              }
            ],
            "description": "卡组级社区来源；删卡或导出空卡组时仍保留完整署名。"
          },
          "community_notices": {
            "additionalProperties": {
              "$ref": "#/$defs/CommunityAttributionNotice"
            },
            "description": "顶层通知之外的逐版署名，以署名正文的 SHA-256 为键。",
            "type": "object"
          },
          "deck": {
            "$ref": "#/$defs/Deck",
            "description": "卡组定义。"
          },
          "exported_at": {
            "description": "导出时间（UTC）。",
            "format": "date-time",
            "type": "string"
          },
          "version": {
            "description": "内容包格式版本（默认 `\"1.0\"`）。",
            "type": "string"
          }
        },
        "required": [
          "version",
          "deck",
          "cards",
          "exported_at"
        ],
        "type": "object"
      },
      "DuckCurve": {
        "description": "闪避包络曲线形状。",
        "enum": [
          "linear",
          "ease_out",
          "exponential"
        ],
        "type": "string"
      },
      "DuckingParams": {
        "description": "音频闪避（Audio Ducking）参数：TTS 发声时压低 BGM。",
        "properties": {
          "attack_ms": {
            "description": "压低所用时间（毫秒），规范要求 <= 150。",
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          },
          "curve": {
            "$ref": "#/$defs/DuckCurve",
            "default": "ease_out"
          },
          "duck_ratio": {
            "description": "闪避后 BGM 音量占基础音量的比例，推荐 0.2 ~ 0.3。",
            "format": "float",
            "type": "number"
          },
          "hold_ms": {
            "description": "TTS 结束后保持压低的时间（毫秒），避免词间呼吸导致音量抖动。",
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          },
          "release_ms": {
            "description": "恢复所用时间（毫秒）。",
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          }
        },
        "required": [
          "duck_ratio",
          "attack_ms",
          "hold_ms",
          "release_ms"
        ],
        "type": "object"
      },
      "PcmLoop": {
        "properties": {
          "bits_per_sample": {
            "format": "uint16",
            "maximum": 65535,
            "minimum": 0,
            "type": "integer"
          },
          "channels": {
            "format": "uint16",
            "maximum": 65535,
            "minimum": 0,
            "type": "integer"
          },
          "frames": {
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          },
          "sample_rate": {
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          },
          "source_end_frame": {
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          },
          "source_sha256": {
            "type": "string"
          },
          "source_start_frame": {
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          }
        },
        "required": [
          "sample_rate",
          "channels",
          "bits_per_sample",
          "frames",
          "source_sha256",
          "source_start_frame",
          "source_end_frame"
        ],
        "type": "object"
      },
      "PublicAttribution": {
        "properties": {
          "author": {
            "$ref": "#/$defs/PublicAuthor"
          },
          "credits": {
            "type": "string"
          },
          "license": {
            "$ref": "#/$defs/CommunityLicense"
          },
          "modification_note": {
            "type": "string"
          },
          "rights_statement": {
            "type": "string"
          },
          "source_url": {
            "description": "复制时由来源实例填入的公开分享页；旧副本可能缺少该字段。",
            "type": [
              "string",
              "null"
            ]
          },
          "sources": {
            "items": {
              "type": "string"
            },
            "type": "array"
          }
        },
        "required": [
          "author",
          "license",
          "credits",
          "sources",
          "rights_statement",
          "modification_note"
        ],
        "type": "object"
      },
      "PublicAuthor": {
        "properties": {
          "pseudonym": {
            "type": "string"
          },
          "public_author_id": {
            "type": "string"
          }
        },
        "required": [
          "public_author_id",
          "pseudonym"
        ],
        "type": "object"
      },
      "TtsTrack": {
        "description": "TTS 发音音轨。",
        "properties": {
          "alignment_quality": {
            "anyOf": [
              {
                "$ref": "#/$defs/AlignmentQuality"
              },
              {
                "type": "null"
              }
            ],
            "description": "缺省表示未知，不从引擎或时间戳推断质量。"
          },
          "audio": {
            "$ref": "#/$defs/AssetRef",
            "description": "音频资产。"
          },
          "audio_kind": {
            "anyOf": [
              {
                "$ref": "#/$defs/AudioKind"
              },
              {
                "type": "null"
              }
            ]
          },
          "duration_ms": {
            "description": "音频总时长（毫秒）。",
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          },
          "engine": {
            "description": "生成该音轨的引擎标识，例如 `placeholder`、`espeak-ng`。",
            "type": "string"
          },
          "language": {
            "description": "BCP-47 语言标签，例如 `en-US`、`zh-CN`。",
            "type": "string"
          },
          "provenance": {
            "anyOf": [
              {
                "$ref": "#/$defs/ContentProvenance"
              },
              {
                "type": "null"
              }
            ],
            "description": "沿用内容来源词汇；仅为来源声明，不表示权利核验。"
          },
          "text": {
            "description": "被朗读的原文。",
            "type": "string"
          },
          "voice": {
            "description": "音色 / 发音人标识。",
            "type": "string"
          },
          "words": {
            "description": "逐词时间戳，按 `start_ms` 升序且互不重叠。",
            "items": {
              "$ref": "#/$defs/WordTimestamp"
            },
            "type": "array"
          }
        },
        "required": [
          "audio",
          "text",
          "language",
          "voice",
          "engine",
          "duration_ms",
          "words"
        ],
        "type": "object"
      },
      "WordTimestamp": {
        "description": "逐字（逐词）时间戳，驱动卡拉 OK 高亮。",
        "properties": {
          "char_end": {
            "description": "在 `TtsTrack.text` 中的结束位置（Unicode 标量下标，不含）。",
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          },
          "char_start": {
            "description": "在 `TtsTrack.text` 中的起始位置（Unicode 标量下标，含）。",
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          },
          "end_ms": {
            "description": "结束时间（毫秒，`end_ms >= start_ms`）。",
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          },
          "start_ms": {
            "description": "起始时间（毫秒，相对音频起点）。",
            "format": "uint32",
            "minimum": 0,
            "type": "integer"
          },
          "text": {
            "description": "该词的展示文本。",
            "type": "string"
          }
        },
        "required": [
          "text",
          "start_ms",
          "end_ms",
          "char_start",
          "char_end"
        ],
        "type": "object"
      }
    },
    "properties": {
      "auto_tts": {
        "type": [
          "boolean",
          "null"
        ]
      },
      "pack": {
        "$ref": "#/$defs/DeckPack"
      },
      "request_id": {
        "type": [
          "string",
          "null"
        ]
      }
    },
    "required": [
      "pack"
    ],
    "type": "object"
  },
  "name": "deck_import",
  "title": "Import deck pack"
}
```

## 资源

`resources/list` 的 OAuth 预检权限为 content:read。每个卡组的动态 URI 由模板表示。

| URI / 模板 | 名称 | MIME | 描述 | resources/read OAuth 权限 |
| --- | --- | --- | --- | --- |
| `memoswish://decks/{deck_id}` | Deck Pack Export | `application/json` | Export a Memoswish deck and all of its micro cards as a portable DeckPack JSON document. | content:read |
| `memoswish://stats` | Learning Statistics | `application/json` | Global FSRS-6 learning statistics (total, seen, due, starred, average retrievability, exposures). | feed:read |

## 提示

提示返回工作流文本。prompts/list 与 prompts/get 的 OAuth 预检权限为 无操作专属 scope，文本中提到的工具仍需各自授权。

### `create_exam_prep_deck`

```json
{
  "arguments": [
    {
      "description": "Exam subject or course name.",
      "name": "subject",
      "required": true
    },
    {
      "description": "Difficulty or target level (e.g. beginner, advanced, AP, JLPT-N1).",
      "name": "level",
      "required": false
    }
  ],
  "description": "Create a structured exam preparation deck covering core concepts, formulas/code, and pitfalls.",
  "name": "create_exam_prep_deck"
}
```

### `explain_difficult_concept`

```json
{
  "arguments": [
    {
      "description": "The concept, theorem, or term to explain.",
      "name": "concept",
      "required": true
    },
    {
      "description": "Target learner profile or background.",
      "name": "audience",
      "required": false
    }
  ],
  "description": "Break down a difficult concept using analogies and turn the explanation into a micro-card sequence.",
  "name": "explain_difficult_concept"
}
```

### `slice_article_to_cards`

```json
{
  "arguments": [
    {
      "description": "Deck title or subject area.",
      "name": "topic",
      "required": true
    },
    {
      "description": "Raw article, notes, or study material to slice.",
      "name": "material",
      "required": true
    }
  ],
  "description": "Slice an article or study note into bite-sized Memoswish micro cards with TTS and mood-matched BGM.",
  "name": "slice_article_to_cards"
}
```
