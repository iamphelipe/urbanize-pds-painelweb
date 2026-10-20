import { NextRequest, NextResponse } from "next/server";

import { requireAuthToken } from "@/lib/apiSecurity";
import { mediaPathSchema } from "@/validators/apiValidator";

const API_URL = process.env.API_URL;

const allowedImageContentTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

function mediaErrorResponse(status: number) {
  if (status === 401) {
    return NextResponse.json(
      { message: "Não autenticado" },
      { status },
    );
  }

  if (status === 403) {
    return NextResponse.json(
      { message: "Você não tem permissão para acessar esta imagem" },
      { status },
    );
  }

  if (status === 404) {
    return NextResponse.json(
      { message: "Imagem não encontrada" },
      { status },
    );
  }

  if (status === 429) {
    return NextResponse.json(
      { message: "Muitas solicitações de imagem" },
      { status },
    );
  }

  return NextResponse.json(
    { message: "Não foi possível carregar a imagem" },
    { status: 502 },
  );
}

export async function GET(request: NextRequest) {
  try {
    const { token, response: authResponse } = await requireAuthToken();

    if (authResponse) return authResponse;

    const mediaPath = mediaPathSchema.safeParse(
      request.nextUrl.searchParams.get("path"),
    );

    if (!mediaPath.success) {
      return NextResponse.json(
        { message: "Caminho de imagem inválido" },
        { status: 400 },
      );
    }

    const backendUrl = new URL(mediaPath.data, API_URL);

    const response = await fetch(backendUrl, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });

    if (!response.ok) {
      return mediaErrorResponse(response.status);
    }

    const contentType = (
      response.headers.get("content-type") ?? ""
    )
      .split(";")[0]
      .trim()
      .toLowerCase();

    if (
      !allowedImageContentTypes.has(contentType) ||
      !response.body
    ) {
      return NextResponse.json(
        { message: "Resposta de imagem inválida" },
        { status: 502 },
      );
    }

    return new NextResponse(response.body, {
      status: 200,
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Disposition": "inline",
        "Content-Type": contentType,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Erro ao carregar imagem autenticada:", error);

    return NextResponse.json(
      { message: "Erro interno no servidor" },
      { status: 500 },
    );
  }
}
