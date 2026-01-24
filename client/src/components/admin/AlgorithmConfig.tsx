import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Save, RotateCcw, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";

/**
 * 算法参数配置组件
 */
export default function AlgorithmConfig() {
  const { toast } = useToast();
  
  // 评分权重
  const [weights, setWeights] = useState({
    liuyao: 35,
    meihua: 25,
    tarot: 20,
    dice: 20,
  });

  // 评级区间
  const [ratings, setRatings] = useState({
    excellent: 80,
    good: 60,
    neutral: 40,
    bad: 20,
  });

  // 六爻算法参数
  const [liuyaoParams, setLiuyaoParams] = useState({
    baseScore: 50,
    noMovingBonus: 10,
    oneMovingBonus: 15,
    manyMovingPenalty: -15,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // 获取配置
  const { data: configs, refetch } = trpc.admin.getAllConfigs.useQuery(undefined, {
    enabled: true,
  });

  // 批量设置配置
  const batchSetMutation = trpc.admin.batchSetConfigs.useMutation({
    onSuccess: () => {
      toast({
        title: "保存成功",
        description: "算法参数已更新",
      });
      refetch();
    },
    onError: (error) => {
      toast({
        title: "保存失败",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // 初始化默认配置
  const initDefaultMutation = trpc.admin.initDefaultConfigs.useMutation({
    onSuccess: () => {
      toast({
        title: "初始化成功",
        description: "已恢复默认配置",
      });
      refetch();
    },
    onError: (error) => {
      toast({
        title: "初始化失败",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // 加载配置
  useEffect(() => {
    if (configs) {
      const configMap = new Map(configs.map(c => [c.configKey, c.configValue]));
      
      // 评分权重
      setWeights({
        liuyao: Number(configMap.get('scoring.weights.liuyao') || 35),
        meihua: Number(configMap.get('scoring.weights.meihua') || 25),
        tarot: Number(configMap.get('scoring.weights.tarot') || 20),
        dice: Number(configMap.get('scoring.weights.dice') || 20),
      });

      // 评级区间
      setRatings({
        excellent: Number(configMap.get('scoring.rating.excellent.min') || 80),
        good: Number(configMap.get('scoring.rating.good.min') || 60),
        neutral: Number(configMap.get('scoring.rating.neutral.min') || 40),
        bad: Number(configMap.get('scoring.rating.bad.min') || 20),
      });

      // 六爻算法参数
      setLiuyaoParams({
        baseScore: Number(configMap.get('algorithm.liuyao.base_score') || 50),
        noMovingBonus: Number(configMap.get('algorithm.liuyao.no_moving_bonus') || 10),
        oneMovingBonus: Number(configMap.get('algorithm.liuyao.one_moving_bonus') || 15),
        manyMovingPenalty: Number(configMap.get('algorithm.liuyao.many_moving_penalty') || -15),
      });

      setLoading(false);
    }
  }, [configs]);

  // 保存配置
  const handleSave = () => {
    setSaving(true);
    
    const configsToSave = [
      // 评分权重
      { key: 'scoring.weights.liuyao', value: String(weights.liuyao), type: 'number' as const, description: '六爻权重（%）' },
      { key: 'scoring.weights.meihua', value: String(weights.meihua), type: 'number' as const, description: '梅花易数权重（%）' },
      { key: 'scoring.weights.tarot', value: String(weights.tarot), type: 'number' as const, description: '塔罗牌权重（%）' },
      { key: 'scoring.weights.dice', value: String(weights.dice), type: 'number' as const, description: '占星骰子权重（%）' },
      
      // 评级区间
      { key: 'scoring.rating.excellent.min', value: String(ratings.excellent), type: 'number' as const, description: '大吉最低分' },
      { key: 'scoring.rating.good.min', value: String(ratings.good), type: 'number' as const, description: '吉最低分' },
      { key: 'scoring.rating.neutral.min', value: String(ratings.neutral), type: 'number' as const, description: '中平最低分' },
      { key: 'scoring.rating.bad.min', value: String(ratings.bad), type: 'number' as const, description: '凶最低分' },
      
      // 六爻算法参数
      { key: 'algorithm.liuyao.base_score', value: String(liuyaoParams.baseScore), type: 'number' as const, description: '六爻基础分' },
      { key: 'algorithm.liuyao.no_moving_bonus', value: String(liuyaoParams.noMovingBonus), type: 'number' as const, description: '0个动爻加分' },
      { key: 'algorithm.liuyao.one_moving_bonus', value: String(liuyaoParams.oneMovingBonus), type: 'number' as const, description: '1个动爻加分' },
      { key: 'algorithm.liuyao.many_moving_penalty', value: String(liuyaoParams.manyMovingPenalty), type: 'number' as const, description: '4-6个动爻减分' },
    ];

    batchSetMutation.mutate({ configs: configsToSave }, {
      onSettled: () => setSaving(false),
    });
  };

  // 恢复默认
  const handleReset = () => {
    if (confirm('确定要恢复默认配置吗？')) {
      initDefaultMutation.mutate();
    }
  };

  // 权重总和校验
  const totalWeight = weights.liuyao + weights.meihua + weights.tarot + weights.dice;
  const isWeightValid = totalWeight === 100;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-accent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 权重校验提示 */}
      {!isWeightValid && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            权重总和必须为100%，当前为 {totalWeight}%
          </AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="weights" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="weights">评分权重</TabsTrigger>
          <TabsTrigger value="ratings">评级区间</TabsTrigger>
          <TabsTrigger value="liuyao">六爻参数</TabsTrigger>
        </TabsList>

        {/* 评分权重 */}
        <TabsContent value="weights" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>四大占卜方法权重</CardTitle>
              <CardDescription>
                调整各占卜方法在综合评分中的权重（总和必须为100%）
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* 六爻 */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>六爻（%）</Label>
                  <span className="text-sm font-medium">{weights.liuyao}%</span>
                </div>
                <Slider
                  value={[weights.liuyao]}
                  onValueChange={([value]) => setWeights({ ...weights, liuyao: value })}
                  min={0}
                  max={100}
                  step={5}
                />
              </div>

              {/* 梅花易数 */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>梅花易数（%）</Label>
                  <span className="text-sm font-medium">{weights.meihua}%</span>
                </div>
                <Slider
                  value={[weights.meihua]}
                  onValueChange={([value]) => setWeights({ ...weights, meihua: value })}
                  min={0}
                  max={100}
                  step={5}
                />
              </div>

              {/* 塔罗牌 */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>塔罗牌（%）</Label>
                  <span className="text-sm font-medium">{weights.tarot}%</span>
                </div>
                <Slider
                  value={[weights.tarot]}
                  onValueChange={([value]) => setWeights({ ...weights, tarot: value })}
                  min={0}
                  max={100}
                  step={5}
                />
              </div>

              {/* 占星骰子 */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>占星骰子（%）</Label>
                  <span className="text-sm font-medium">{weights.dice}%</span>
                </div>
                <Slider
                  value={[weights.dice]}
                  onValueChange={([value]) => setWeights({ ...weights, dice: value })}
                  min={0}
                  max={100}
                  step={5}
                />
              </div>

              <div className="pt-4 border-t">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">权重总和</span>
                  <span className={totalWeight === 100 ? 'text-green-500' : 'text-red-500'}>
                    {totalWeight}%
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 评级区间 */}
        <TabsContent value="ratings" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>评级区间设置</CardTitle>
              <CardDescription>
                设置不同评级的最低分数（0-100分）
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>大吉（最低分）</Label>
                <Input
                  type="number"
                  value={ratings.excellent}
                  onChange={(e) => setRatings({ ...ratings, excellent: Number(e.target.value) })}
                  min={0}
                  max={100}
                />
              </div>

              <div className="space-y-2">
                <Label>吉（最低分）</Label>
                <Input
                  type="number"
                  value={ratings.good}
                  onChange={(e) => setRatings({ ...ratings, good: Number(e.target.value) })}
                  min={0}
                  max={100}
                />
              </div>

              <div className="space-y-2">
                <Label>中平（最低分）</Label>
                <Input
                  type="number"
                  value={ratings.neutral}
                  onChange={(e) => setRatings({ ...ratings, neutral: Number(e.target.value) })}
                  min={0}
                  max={100}
                />
              </div>

              <div className="space-y-2">
                <Label>凶（最低分）</Label>
                <Input
                  type="number"
                  value={ratings.bad}
                  onChange={(e) => setRatings({ ...ratings, bad: Number(e.target.value) })}
                  min={0}
                  max={100}
                />
              </div>

              <div className="pt-4 border-t text-sm text-muted-foreground">
                <p>当前评级区间：</p>
                <ul className="mt-2 space-y-1">
                  <li>• 大吉：{ratings.excellent}-100分</li>
                  <li>• 吉：{ratings.good}-{ratings.excellent - 1}分</li>
                  <li>• 中平：{ratings.neutral}-{ratings.good - 1}分</li>
                  <li>• 凶：{ratings.bad}-{ratings.neutral - 1}分</li>
                  <li>• 大凶：0-{ratings.bad - 1}分</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 六爻算法参数 */}
        <TabsContent value="liuyao" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>六爻算法参数</CardTitle>
              <CardDescription>
                调整六爻占卜的评分算法参数
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>基础分</Label>
                <Input
                  type="number"
                  value={liuyaoParams.baseScore}
                  onChange={(e) => setLiuyaoParams({ ...liuyaoParams, baseScore: Number(e.target.value) })}
                  min={0}
                  max={100}
                />
                <p className="text-sm text-muted-foreground">
                  所有卦象的起始分数
                </p>
              </div>

              <div className="space-y-2">
                <Label>0个动爻加分</Label>
                <Input
                  type="number"
                  value={liuyaoParams.noMovingBonus}
                  onChange={(e) => setLiuyaoParams({ ...liuyaoParams, noMovingBonus: Number(e.target.value) })}
                  min={-50}
                  max={50}
                />
                <p className="text-sm text-muted-foreground">
                  静卦（无动爻）的加分
                </p>
              </div>

              <div className="space-y-2">
                <Label>1个动爻加分</Label>
                <Input
                  type="number"
                  value={liuyaoParams.oneMovingBonus}
                  onChange={(e) => setLiuyaoParams({ ...liuyaoParams, oneMovingBonus: Number(e.target.value) })}
                  min={-50}
                  max={50}
                />
                <p className="text-sm text-muted-foreground">
                  单动爻的加分
                </p>
              </div>

              <div className="space-y-2">
                <Label>4-6个动爻减分</Label>
                <Input
                  type="number"
                  value={liuyaoParams.manyMovingPenalty}
                  onChange={(e) => setLiuyaoParams({ ...liuyaoParams, manyMovingPenalty: Number(e.target.value) })}
                  min={-50}
                  max={50}
                />
                <p className="text-sm text-muted-foreground">
                  动爻过多时的减分（负数表示减分）
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* 操作按钮 */}
      <div className="flex items-center gap-4">
        <Button
          onClick={handleSave}
          disabled={saving || !isWeightValid}
          className="gap-2"
        >
          {saving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              保存中...
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              保存配置
            </>
          )}
        </Button>

        <Button
          onClick={handleReset}
          variant="outline"
          className="gap-2"
        >
          <RotateCcw className="w-4 h-4" />
          恢复默认
        </Button>
      </div>
    </div>
  );
}
