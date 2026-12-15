import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ message: "Groups API endpoint" });
}

export async function POST(request: Request) {
  const data = await request.json();
  return NextResponse.json({ 
    message: "Group created", 
    data 
  });
}

export async function PUT(request: Request) {
  const data = await request.json();
  return NextResponse.json({ 
    message: "Group updated", 
    data 
  });
}

export async function DELETE(request: Request) {
  const { id } = await request.json();
  return NextResponse.json({ message: "Group deleted", id });
}