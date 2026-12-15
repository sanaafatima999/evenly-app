import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ message: "Expenses API endpoint" });
}

export async function POST(request: Request) {
  const data = await request.json();
  return NextResponse.json({ 
    message: "Expense created", 
    data 
  });
}

export async function PUT(request: Request) {
  const data = await request.json();
  return NextResponse.json({ 
    message: "Expense updated", 
    data 
  });
}

export async function DELETE(request: Request) {
  const { id } = await request.json();
  return NextResponse.json({ message: "Expense deleted", id });
}