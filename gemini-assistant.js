(function (global) {
  "use strict";

  const ENDPOINT = "https://generativelanguage.googleapis.com/v1/interactions";
  const MODELS = ["gemini-4-hydrogen", "gemini-4-argon", "gemini-4-neon"];
  const DEFAULT_MODEL = "gemini-4-hydrogen";

  const DEFAULT_PROFILE =
    "Graduando em Análise e Desenvolvimento de Sistemas (ADS - FMU, conclusão dez/2026), disponibilidade imediata e integral (CLT horário comercial) e para projetos freelance remotos. 4 anos e 8 meses de experiência na SPDM com atendimento de alto volume ao público e registro, análise e tratamento de ocorrências no sistema da Secretaria de Saúde de São Paulo. Habilidades: Suporte Técnico N1 / Help Desk, suporte a sistemas e implantação, diagnóstico de problemas, organização de dados e planilhas (Excel/Google Sheets) e desenvolvimento web (HTML, CSS e JavaScript). Base: São Paulo/SP e 100% Remoto.";

  const ANALYSIS_RESPONSE_FORMAT = {
    type: "text",
    mime_type: "application/json",
    schema: {
      type: "object",
      properties: {
        tipo: { type: "string", enum: ["CLT", "FREELA"] },
        empresa: { type: "string" },
        cargo: { type: "string" },
        categoria: {
          type: "string",
          enum: [
            "Suporte Técnico / Help Desk",
            "Suporte a Sistemas / Implantação",
            "Freela Suporte / Dados",
            "Freela Web (HTML/CSS/JS)"
          ]
        },
        modelo: {
          type: "string",
          enum: ["Remoto", "Híbrido (SP)", "Presencial (SP)"]
        },
        aderencia: { type: "integer" },
        resumo_fit: { type: "string" },
        pontos_fortes: {
          type: "array",
          items: { type: "string" },
          maxItems: 4
        },
        lacunas_ou_alertas: {
          type: "array",
          items: { type: "string" },
          maxItems: 3
        },
        perguntas_estrategicas: {
          type: "array",
          items: { type: "string" },
          maxItems: 3
        },
        proposta_personalizada: { type: "string" }
      },
      required: [
        "tipo",
        "empresa",
        "cargo",
        "categoria",
        "modelo",
        "aderencia",
        "resumo_fit",
        "pontos_fortes",
        "lacunas_ou_alertas",
        "perguntas_estrategicas",
        "proposta_personalizada"
      ]
    }
  };

  function collectTextFromStep(step) {
    if (!step || !Array.isArray(step.content)) return "";
    return step.content
      .filter((part) => part && part.type === "text" && typeof part.text === "string")
      .map((part) => part.text)
      .join("");
  }

  function extractOutputText(interaction) {
    if (!interaction || !Array.isArray(interaction.steps) || !interaction.steps.length) {
      return "";
    }

    const steps = interaction.steps;
    let endIdx = steps.length - 1;

    while (endIdx >= 0 && steps[endIdx]?.type !== "model_output") {
      endIdx--;
    }

    if (endIdx < 0) return "";

    let startIdx = endIdx;
    while (startIdx > 0 && steps[startIdx - 1]?.type === "model_output") {
      startIdx--;
    }

    const parts = [];
    for (let i = startIdx; i <= endIdx; i++) {
      const txt = collectTextFromStep(steps[i]);
      if (txt) parts.push(txt);
    }
    return parts.join("");
  }

  function hasUrlContextResult(interaction) {
    if (!interaction || !Array.isArray(interaction.steps)) return false;
    return interaction.steps.some(
      (step) => step && step.type === "url_context_result" && !step.is_error
    );
  }

  function parseJsonResponse(rawText) {
    const cleaned = String(rawText || "")
      .trim()
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    if (!cleaned) {
      throw new Error("O Gemini retornou uma resposta vazia.");
    }

    try {
      return JSON.parse(cleaned);
    } catch (err) {
      throw new Error("Não foi possível interpretar o JSON retornado pelo Gemini.");
    }
  }

  function buildHttpErrorMessage(status, payload) {
    const apiMsg = payload?.error?.message || payload?.message || "";
    if (status === 400) {
      return `Requisição inválida (400): ${apiMsg || "verifique os dados enviados."}`;
    }
    if (status === 401 || status === 403) {
      return `Chave de API inválida ou sem permissão (${status}). Confira sua chave do Google AI Studio.`;
    }
    if (status === 404) {
      return `Modelo ou recurso não encontrado (404): ${apiMsg || "verifique o modelo selecionado."}`;
    }
    if (status === 429) {
      return `Limite de requisições ou cota atingido (429). Aguarde alguns instantes e tente novamente.`;
    }
    return `Erro na API Gemini (${status}): ${apiMsg || "falha inesperada."}`;
  }

  async function createInteraction({ apiKey, body }) {
    const trimmedKey = String(apiKey || "").trim();
    if (!trimmedKey) {
      throw new Error("Configure sua Gemini API Key antes de usar o assistente.");
    }

    let response;
    try {
      response = await fetch(ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": trimmedKey
        },
        body: JSON.stringify(body)
      });
    } catch (networkErr) {
      throw new Error(
        "Falha de conexão com a API Gemini. Verifique sua internet ou bloqueios de rede."
      );
    }

    let data = null;
    try {
      data = await response.json();
    } catch (_) {
      data = null;
    }

    if (!response.ok) {
      throw new Error(buildHttpErrorMessage(response.status, data));
    }

    if (!data || data.status === "failed" || (Array.isArray(data.errors) && data.errors.length)) {
      const firstErr = Array.isArray(data?.errors) && data.errors[0]?.message;
      throw new Error(firstErr || "A interação com o Gemini falhou.");
    }

    return {
      interaction: data,
      id: data.id || null,
      text: extractOutputText(data),
      usage: data.usage || null,
      usedUrlContext: hasUrlContextResult(data)
    };
  }

  function resolveModel(model) {
    return MODELS.includes(model) ? model : DEFAULT_MODEL;
  }

  function resolveProfile(profile) {
    const trimmed = String(profile || "").trim();
    return trimmed || DEFAULT_PROFILE;
  }

  async function analyzeOpportunity({
    apiKey,
    model,
    profile,
    rawInput,
    jobUrl,
    useUrlContext
  }) {
    const trimmedInput = String(rawInput || "").trim();
    const trimmedUrl = String(jobUrl || "").trim();
    const hasHttpUrl = /^https?:\/\/\S+$/i.test(trimmedUrl);

    if (!trimmedInput && !(useUrlContext && hasHttpUrl)) {
      throw new Error(
        "Cole a descrição da vaga/projeto ou informe um link válido com URL Context ativado."
      );
    }

    const systemInstruction =
      "Você é um consultor de carreira em TI e especialista em propostas freelance no Brasil. " +
      "Analise a oportunidade comparando-a objetivamente com o perfil do candidato, sem inventar experiências ou tecnologias que não estejam no perfil. " +
      "Classifique o tipo (CLT ou FREELA), a categoria mais próxima do painel e o modelo de trabalho. " +
      "Calcule uma nota de aderência de 0 a 100 e redija uma proposta_personalizada pronta para copiar e enviar em português do Brasil (4 a 6 linhas, direta, humana e persuasiva).";

    const inputSections = [`PERFIL DO CANDIDATO:\n${resolveProfile(profile)}`];

    if (trimmedUrl) {
      inputSections.push(
        hasHttpUrl && useUrlContext
          ? `LINK DA OPORTUNIDADE (leia o conteúdo deste link via url_context se necessário):\n${trimmedUrl}`
          : `LINK DE REFERÊNCIA DA OPORTUNIDADE:\n${trimmedUrl}`
      );
    }

    if (trimmedInput) {
      inputSections.push(`DESCRIÇÃO / BRIEFING DA OPORTUNIDADE:\n${trimmedInput}`);
    } else {
      inputSections.push(
        "DESCRIÇÃO / BRIEFING DA OPORTUNIDADE:\nExtraia os detalhes diretamente do link informado acima."
      );
    }

    const body = {
      model: resolveModel(model),
      system_instruction: systemInstruction,
      input: inputSections.join("\n\n"),
      response_format: ANALYSIS_RESPONSE_FORMAT
    };

    if (useUrlContext && hasHttpUrl) {
      body.tools = [{ type: "url_context" }];
    }

    const res = await createInteraction({ apiKey, body });
    const parsed = parseJsonResponse(res.text);

    const scoreNum = Number(parsed.aderencia);
    const clampedScore = Number.isFinite(scoreNum)
      ? Math.max(0, Math.min(100, Math.round(scoreNum)))
      : 0;

    const analysis = {
      tipo: parsed.tipo === "FREELA" ? "FREELA" : "CLT",
      empresa: String(parsed.empresa || "Não informada").trim(),
      cargo: String(parsed.cargo || "Oportunidade TI").trim(),
      categoria: parsed.categoria || "Suporte Técnico / Help Desk",
      modelo: parsed.modelo || "Remoto",
      aderencia: clampedScore,
      resumo_fit: String(parsed.resumo_fit || "").trim(),
      pontos_fortes: Array.isArray(parsed.pontos_fortes) ? parsed.pontos_fortes : [],
      lacunas_ou_alertas: Array.isArray(parsed.lacunas_ou_alertas)
        ? parsed.lacunas_ou_alertas
        : [],
      perguntas_estrategicas: Array.isArray(parsed.perguntas_estrategicas)
        ? parsed.perguntas_estrategicas
        : [],
      proposta_personalizada: String(parsed.proposta_personalizada || "").trim()
    };

    return {
      interactionId: res.id,
      analysis,
      usage: res.usage,
      usedUrlContext: res.usedUrlContext
    };
  }

  async function generatePitchForJob({ apiKey, model, profile, job }) {
    if (!job) {
      throw new Error("Oportunidade não encontrada.");
    }

    const isFreela = job.type === "FREELA";
    const systemInstruction =
      "Você é um especialista em candidaturas de TI e propostas freelance no Brasil. " +
      "Gere APENAS o texto final da mensagem/proposta pronta para copiar e enviar em português do Brasil, " +
      "sem título, sem markdown, sem aspas externas e sem explicações extras. " +
      "Mantenha entre 4 e 6 linhas, tom profissional e natural, sem inventar experiências ausentes no perfil.";

    const input = [
      `PERFIL DO CANDIDATO:\n${resolveProfile(profile)}`,
      `OPORTUNIDADE (${isFreela ? "PROJETO FREELA" : "VAGA CLT"}):`,
      `- Empresa / Cliente: ${job.company || "Não informado"}`,
      `- Cargo / Escopo: ${job.title || "Não informado"}`,
      `- Frente / Categoria: ${job.category || "Não informada"}`,
      `- Modelo: ${job.model || "Não informado"}`,
      `- Plataforma: ${job.platform || "Não informada"}`,
      `- Observações: ${job.note || "Nenhuma"}`,
      "",
      isFreela
        ? "Escreva uma proposta comercial objetiva focada em resolução do problema, clareza na entrega e convite para alinhar escopo e prazo."
        : "Escreva uma mensagem de apresentação objetiva destacando aderência à vaga, experiência prática e disponibilidade imediata."
    ].join("\n");

    const res = await createInteraction({
      apiKey,
      body: {
        model: resolveModel(model),
        system_instruction: systemInstruction,
        input
      }
    });

    return {
      interactionId: res.id,
      text: res.text.trim(),
      usage: res.usage
    };
  }

  async function refinePitch({
    apiKey,
    model,
    profile,
    currentPitch,
    instruction,
    previousInteractionId
  }) {
    const trimmedPitch = String(currentPitch || "").trim();
    const trimmedInstruction = String(instruction || "").trim();

    if (!trimmedPitch) {
      throw new Error("Escreva ou gere uma mensagem antes de pedir um refinamento.");
    }
    if (!trimmedInstruction) {
      throw new Error("Informe qual ajuste você deseja fazer na mensagem.");
    }

    const systemInstruction =
      "Reescreva/ajuste a mensagem ou proposta conforme o pedido do usuário, mantendo fidelidade ao perfil do candidato. " +
      "Retorne APENAS o texto final pronto para copiar e enviar em português do Brasil, sem JSON, sem explicações e sem aspas externas.";

    const body = {
      model: resolveModel(model),
      system_instruction: systemInstruction
    };

    if (previousInteractionId) {
      body.previous_interaction_id = previousInteractionId;
      body.input = `Texto atual no editor:\n${trimmedPitch}\n\nAjuste solicitado: ${trimmedInstruction}`;
    } else {
      body.input = `PERFIL DO CANDIDATO:\n${resolveProfile(profile)}\n\nTexto atual no editor:\n${trimmedPitch}\n\nAjuste solicitado: ${trimmedInstruction}`;
    }

    const res = await createInteraction({ apiKey, body });

    return {
      interactionId: res.id,
      text: res.text.trim(),
      usage: res.usage
    };
  }

  global.GeminiRadar = {
    ENDPOINT,
    MODELS,
    DEFAULT_MODEL,
    DEFAULT_PROFILE,
    extractOutputText,
    analyzeOpportunity,
    generatePitchForJob,
    refinePitch
  };
})(window);
