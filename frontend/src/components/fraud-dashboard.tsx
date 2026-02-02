"use client";

import { useState } from "react";
// FIX 1: Ensure this import is exactly like this
import { useQuery, useMutation } from "@tanstack/react-query";
import axios from "axios";
import { 
  ShieldAlert, ShieldCheck, Activity, BrainCircuit, 
  Server, Lock, AlertTriangle 
} from "lucide-react";
import { LineChart, Line, ResponsiveContainer } from 'recharts';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

// --- STRICT TYPES TO FIX 'ANY' ERRORS ---
interface AgentLog {
  agent_name: string;
  analysis: string;
  risk_contribution: number;
}

interface AnalysisResult {
  transaction_id: string;
  is_fraud: boolean;
  fraud_score: number;
  action: string;
  agent_logs: AgentLog[];
}

interface SystemStats {
  total_transactions: number;
  fraud_detected: number;
  fraud_rate: number;
}

const API_URL = "http://localhost:8000";

export default function FraudDashboard() {
  const [open, setOpen] = useState(false);

  // 1. POLLING
  const { data: stats } = useQuery<SystemStats>({
    queryKey: ['system-stats'],
    queryFn: async () => {
      const res = await axios.get(`${API_URL}/stats`);
      return res.data;
    },
    refetchInterval: 2000
  });

  // 2. MUTATION (With Explicit Types)
  // This <AnalysisResult> generic tells TS what the 'data' variable will look like
  const mutation = useMutation<AnalysisResult, Error, any>({
    mutationFn: async (formData: any) => {
      const res = await axios.post(`${API_URL}/analyze`, formData);
      return res.data;
    },
    onSuccess: () => setOpen(false)
  });

  const chartData = [
    { time: '10:00', load: 45 },
    { time: '10:05', load: 52 },
    { time: '10:10', load: 38 },
    { time: '10:15', load: 65 },
    { time: '10:20', load: 48 },
    { time: '10:25', load: stats?.total_transactions ? stats.total_transactions % 100 : 50 }
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    
    // Safety check for form elements
    const amountInput = form.elements.namedItem('amount') as HTMLInputElement;
    const senderInput = form.elements.namedItem('sender') as HTMLInputElement;
    const locationInput = form.elements.namedItem('location') as HTMLInputElement;

    mutation.mutate({
      transaction_id: `TXN-${Math.floor(Math.random()*10000)}`,
      amount: parseFloat(amountInput.value),
      sender_id: senderInput.value,
      location: locationInput.value,
      transaction_type: "SEND_MONEY"
    });
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <ShieldAlert className="h-8 w-8 text-blue-600" />
            M-Pesa Fraud Guardian
          </h1>
          <p className="text-muted-foreground">CrewAI Orchestration & Cassandra Real-Time Log</p>
        </div>
        
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="lg" className="bg-blue-600 hover:bg-blue-700">
              <Activity className="mr-2 h-4 w-4" />
              Simulate Transaction
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Inject Test Transaction</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Amount (KES)</label>
                  <Input name="amount" type="number" defaultValue="75000" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Sender ID</label>
                  <Input name="sender" defaultValue="KE-SENDER-01" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Location</label>
                  <Input name="location" defaultValue="Nairobi" />
                </div>
              </div>
              <Button type="submit" disabled={mutation.isPending} className="w-full">
                {mutation.isPending ? "Agents Analyzing..." : "Process Transaction"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Transactions</CardTitle>
            <Server className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.total_transactions || "..."}</div>
          </CardContent>
        </Card>
        <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Fraud Detected</CardTitle>
                <AlertTriangle className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold text-red-600">{stats?.fraud_detected || "..."}</div>
            </CardContent>
        </Card>
        <Card className="col-span-2">
            <CardHeader className="pb-2">
                <CardTitle className="text-sm">Live System Load</CardTitle>
            </CardHeader>
            <div className="h-[80px] w-full px-4">
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
                        <Line type="monotone" dataKey="load" stroke="#2563eb" strokeWidth={2} dot={false} />
                    </LineChart>
                </ResponsiveContainer>
            </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Result Card */}
        <div className="lg:col-span-1">
          {mutation.isPending ? (
            <Card className="h-full flex flex-col justify-center items-center p-8">
                <BrainCircuit className="h-16 w-16 text-blue-500 animate-pulse mb-4" />
                <h3 className="text-xl font-semibold">Agents Working...</h3>
                <Progress value={60} className="w-[80%] mt-6 h-2" />
            </Card>
          ) : mutation.data ? (
            <Card className={`h-full border-t-4 ${mutation.data.is_fraud ? "border-t-red-500" : "border-t-green-500"}`}>
                <CardHeader>
                    <CardTitle>Analysis Result</CardTitle>
                    <CardDescription>Transaction {mutation.data.transaction_id}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6 text-center">
                    {mutation.data.is_fraud ? (
                         <div className="bg-red-50 text-red-700 p-4 rounded-full w-24 h-24 mx-auto flex items-center justify-center">
                            <ShieldAlert size={48} />
                         </div>
                    ) : (
                        <div className="bg-green-50 text-green-700 p-4 rounded-full w-24 h-24 mx-auto flex items-center justify-center">
                            <ShieldCheck size={48} />
                        </div>
                    )}
                    <div>
                        <div className="text-4xl font-bold">{(mutation.data.fraud_score * 100).toFixed(1)}%</div>
                        <div className="text-sm text-muted-foreground">RISK SCORE</div>
                    </div>
                    <Alert variant={mutation.data.is_fraud ? "destructive" : "default"}>
                        <Lock className="h-4 w-4" />
                        <AlertTitle>Action: {mutation.data.action}</AlertTitle>
                    </Alert>
                </CardContent>
            </Card>
          ) : (
            <Card className="h-full flex flex-col justify-center items-center text-muted-foreground border-dashed">
                <Activity size={48} className="mb-4 opacity-20" />
                <p>Waiting for transaction stream...</p>
            </Card>
          )}
        </div>

        {/* Logs */}
        <Card className="lg:col-span-2">
            <CardHeader>
                <CardTitle>Backend Orchestration Logs</CardTitle>
                <CardDescription>Real-time decision making process</CardDescription>
            </CardHeader>
            <CardContent>
                {mutation.data ? (
                    <Accordion type="single" collapsible className="w-full" defaultValue="item-0">
                        {/* FIX 2 & 3: Explicitly typed 'log' and 'index' here */}
                        {mutation.data.agent_logs.map((log: AgentLog, index: number) => (
                            <AccordionItem key={index} value={`item-${index}`}>
                                <AccordionTrigger className="hover:no-underline">
                                    <div className="flex items-center justify-between w-full pr-4">
                                        <span className="flex items-center gap-2">
                                            <BrainCircuit className="h-4 w-4 text-blue-500" />
                                            {log.agent_name}
                                        </span>
                                        <Badge variant={log.risk_contribution > 0.5 ? "destructive" : "outline"}>
                                            Risk: {(log.risk_contribution * 100).toFixed(0)}%
                                        </Badge>
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent className="bg-slate-900 text-slate-50 p-4 rounded-md font-mono text-sm mt-2">
                                    {">"} {log.analysis}
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                ) : (
                    <div className="flex items-center justify-center h-40 text-muted-foreground">
                        No active logs
                    </div>
                )}
            </CardContent>
        </Card>
      </div>
    </div>
  );
}