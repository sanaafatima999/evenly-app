import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ message: "Users API endpoint" });
}

export async function POST(request: Request) {
  const data = await request.json();
  return NextResponse.json({ message: "User created", data });
}