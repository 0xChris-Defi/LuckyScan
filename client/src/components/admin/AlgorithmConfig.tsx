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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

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

  // 六爱算法参数
  const [liuyaoParams, setLiuyaoParams] = useState({
    baseScore: 50,
    noMovingBonus: 10,
    oneMovingBonus: 15,
    manyMovingPenalty: -15,
  });

  // 梅花易数算法参数
  const [meihuaParams, setMeihuaParams] = useState({
    baseScore: 50,
    tiyuMatchBonus: 20,
    tiyuConflictPenalty: -20,
    mutualBonus: 10,
  });

  // 塔罗牌算法参数
  const [tarotParams, setTarotParams] = useState({
    baseScore: 50,
    uprightBonus: 15,
    reversedPenalty: -15,
    positionWeightPast: 0.2,
    positionWeightPresent: 0.5,
    positionWeightFuture: 0.3,
  });

  // 占星骰子算法参数
  const [diceParams, setDiceParams] = useState({
    baseScore: 50,
    favorablePlanetBonus: 15,
    unfavorablePlanetPenalty: -15,
    favorableHouseBonus: 10,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showTemplateDialog, setShowTemplateDialog] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<string>("");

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

  // 获取预设模板
  const { data: templates } = trpc.admin.getPresetTemplates.useQuery();

  // 应用预设模板
  const applyTemplateMutation = trpc.admin.applyPresetTemplate.useMutation({
    onSuccess: (data) => {
      toast({
        title: "模板应用成功",
        description: `已应用 ${data.template} 模板，更新了 ${data.appliedCount} 个配置项`,
      });
      setShowTemplateDialog(false);
      refetch();
    },
    onError: (error) => {
      toast({
        title: "模板应用失败",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // 处理模板应用
  const handleApplyTemplate = () => {
    if (!selectedTemplate) return;
    applyTemplateMutation.mutate({ templateId: selectedTemplate });
  };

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

      // 六爱算法参数
      setLiuyaoParams({
        baseScore: Number(configMap.get('algorithm.liuyao.base_score') || 50),
        noMovingBonus: Number(configMap.get('algorithm.liuyao.no_moving_bonus') || 10),
        oneMovingBonus: Number(configMap.get('algorithm.liuyao.one_moving_bonus') || 15),
        manyMovingPenalty: Number(configMap.get('algorithm.liuyao.many_moving_penalty') || -15),
      });

      // 梅花易数算法参数
      setMeihuaParams({
        baseScore: Number(configMap.get('algorithm.meihua.base_score') || 50),
        tiyuMatchBonus: Number(configMap.get('algorithm.meihua.tiyu_match_bonus') || 20),
        tiyuConflictPenalty: Number(configMap.get('algorithm.meihua.tiyu_conflict_penalty') || -20),
        mutualBonus: Number(configMap.get('algorithm.meihua.mutual_bonus') || 10),
      });

      // 塔罗牌算法参数
      setTarotParams({
        baseScore: Number(configMap.get('algorithm.tarot.base_score') || 50),
        uprightBonus: Number(configMap.get('algorithm.tarot.upright_bonus') || 15),
        reversedPenalty: Number(configMap.get('algorithm.tarot.reversed_penalty') || -15),
        positionWeightPast: Number(configMap.get('algorithm.tarot.position_weight.past') || 0.2),
        positionWeightPresent: Number(configMap.get('algorithm.tarot.position_weight.present') || 0.5),
        positionWeightFuture: Number(configMap.get('algorithm.tarot.position_weight.future') || 0.3),
      });

      // 占星骰子算法参数
      setDiceParams({
        baseScore: Number(configMap.get('algorithm.dice.base_score') || 50),
        favorablePlanetBonus: Number(configMap.get('algorithm.dice.favorable_planet_bonus') || 15),
        unfavorablePlanetPenalty: Number(configMap.get('algorithm.dice.unfavorable_planet_penalty') || -15),
        favorableHouseBonus: Number(configMap.get('algorithm.dice.favorable_house_bonus') || 10),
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
      
      // 六爱算法参数
      { key: 'algorithm.liuyao.base_score', value: String(liuyaoParams.baseScore), type: 'number' as const, description: '六爱基础分' },
      { key: 'algorithm.liuyao.no_moving_bonus', value: String(liuyaoParams.noMovingBonus), type: 'number' as const, description: '0个动爱加分' },
      { key: 'algorithm.liuyao.one_moving_bonus', value: String(liuyaoParams.oneMovingBonus), type: 'number' as const, description: '1个动爱加分' },
      { key: 'algorithm.liuyao.many_moving_penalty', value: String(liuyaoParams.manyMovingPenalty), type: 'number' as const, description: '4-6个动爱减分' },
      
      // 梅花易数算法参数
      { key: 'algorithm.meihua.base_score', value: String(meihuaParams.baseScore), type: 'number' as const, description: '梅花易数基础分' },
      { key: 'algorithm.meihua.tiyu_match_bonus', value: String(meihuaParams.tiyuMatchBonus), type: 'number' as const, description: '体用相生加分' },
      { key: 'algorithm.meihua.tiyu_conflict_penalty', value: String(meihuaParams.tiyuConflictPenalty), type: 'number' as const, description: '体用相克减分' },
      { key: 'algorithm.meihua.mutual_bonus', value: String(meihuaParams.mutualBonus), type: 'number' as const, description: '互卦吉利加分' },
      
      // 塔罗牌算法参数
      { key: 'algorithm.tarot.base_score', value: String(tarotParams.baseScore), type: 'number' as const, description: '塔罗牌基础分' },
      { key: 'algorithm.tarot.upright_bonus', value: String(tarotParams.uprightBonus), type: 'number' as const, description: '正位加分（正面牌）' },
      { key: 'algorithm.tarot.reversed_penalty', value: String(tarotParams.reversedPenalty), type: 'number' as const, description: '逆位减分（正面牌）' },
      { key: 'algorithm.tarot.position_weight.past', value: String(tarotParams.positionWeightPast), type: 'number' as const, description: '过去位置权重' },
      { key: 'algorithm.tarot.position_weight.present', value: String(tarotParams.positionWeightPresent), type: 'number' as const, description: '现在位置权重' },
      { key: 'algorithm.tarot.position_weight.future', value: String(tarotParams.positionWeightFuture), type: 'number' as const, description: '未来位置权重' },
      
      // 占星骰子算法参数
      { key: 'algorithm.dice.base_score', value: String(diceParams.baseScore), type: 'number' as const, description: '占星骰子基础分' },
      { key: 'algorithm.dice.favorable_planet_bonus', value: String(diceParams.favorablePlanetBonus), type: 'number' as const, description: '吉利行星加分（木星、金星）' },
      { key: 'algorithm.dice.unfavorable_planet_penalty', value: String(diceParams.unfavorablePlanetPenalty), type: 'number' as const, description: '凶险行星减分（土星、火星）' },
      { key: 'algorithm.dice.favorable_house_bonus', value: String(diceParams.favorableHouseBonus), type: 'number' as const, description: '吉利宫位加分（2、5、8、11宫）' },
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
      {/* 预设模板选择器 */}
      <Card>
        <CardHeader>
          <CardTitle>配置预设模板</CardTitle>
          <CardDescription>
            快速应用预设的算法参数配置方案
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <Button
              variant="outline"
              onClick={() => setShowTemplateDialog(true)}
              disabled={!templates || templates.length === 0}
            >
              选择预设模板
            </Button>
            <div className="flex-1" />
            <Button
              variant="outline"
              onClick={() => initDefaultMutation.mutate()}
              disabled={initDefaultMutation.isPending}
            >
              {initDefaultMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              <RotateCcw className="mr-2 h-4 w-4" />
              恢复默认配置
            </Button>
          </div>
        </CardContent>
      </Card>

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
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="weights">评分权重</TabsTrigger>
          <TabsTrigger value="ratings">评级区间</TabsTrigger>
          <TabsTrigger value="liuyao">六爱</TabsTrigger>
          <TabsTrigger value="meihua">梅花</TabsTrigger>
          <TabsTrigger value="tarot">塔罗</TabsTrigger>
          <TabsTrigger value="dice">骰子</TabsTrigger>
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

        {/* 梅花易数算法参数 */}
        <TabsContent value="meihua" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>梅花易数算法参数</CardTitle>
              <CardDescription>
                调整梅花易数占卜的评分算法参数
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>基础分</Label>
                <Input
                  type="number"
                  value={meihuaParams.baseScore}
                  onChange={(e) => setMeihuaParams({ ...meihuaParams, baseScore: Number(e.target.value) })}
                  min={0}
                  max={100}
                />
                <p className="text-sm text-muted-foreground">
                  所有卦象的起始分数
                </p>
              </div>

              <div className="space-y-2">
                <Label>体用相生加分</Label>
                <Input
                  type="number"
                  value={meihuaParams.tiyuMatchBonus}
                  onChange={(e) => setMeihuaParams({ ...meihuaParams, tiyuMatchBonus: Number(e.target.value) })}
                  min={-50}
                  max={50}
                />
                <p className="text-sm text-muted-foreground">
                  体卦与用卦五行相生时的加分
                </p>
              </div>

              <div className="space-y-2">
                <Label>体用相克减分</Label>
                <Input
                  type="number"
                  value={meihuaParams.tiyuConflictPenalty}
                  onChange={(e) => setMeihuaParams({ ...meihuaParams, tiyuConflictPenalty: Number(e.target.value) })}
                  min={-50}
                  max={50}
                />
                <p className="text-sm text-muted-foreground">
                  体卦与用卦五行相克时的减分（负数表示减分）
                </p>
              </div>

              <div className="space-y-2">
                <Label>互卦吉利加分</Label>
                <Input
                  type="number"
                  value={meihuaParams.mutualBonus}
                  onChange={(e) => setMeihuaParams({ ...meihuaParams, mutualBonus: Number(e.target.value) })}
                  min={-50}
                  max={50}
                />
                <p className="text-sm text-muted-foreground">
                  互卦五行吉利时的加分
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 塔罗牌算法参数 */}
        <TabsContent value="tarot" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>塔罗牌算法参数</CardTitle>
              <CardDescription>
                调整塔罗牌占卜的评分算法参数
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>基础分</Label>
                <Input
                  type="number"
                  value={tarotParams.baseScore}
                  onChange={(e) => setTarotParams({ ...tarotParams, baseScore: Number(e.target.value) })}
                  min={0}
                  max={100}
                />
                <p className="text-sm text-muted-foreground">
                  所有牌阵的起始分数
                </p>
              </div>

              <div className="space-y-2">
                <Label>正位加分（正面牌）</Label>
                <Input
                  type="number"
                  value={tarotParams.uprightBonus}
                  onChange={(e) => setTarotParams({ ...tarotParams, uprightBonus: Number(e.target.value) })}
                  min={-50}
                  max={50}
                />
                <p className="text-sm text-muted-foreground">
                  正面牌处于正位时的加分
                </p>
              </div>

              <div className="space-y-2">
                <Label>逆位减分（正面牌）</Label>
                <Input
                  type="number"
                  value={tarotParams.reversedPenalty}
                  onChange={(e) => setTarotParams({ ...tarotParams, reversedPenalty: Number(e.target.value) })}
                  min={-50}
                  max={50}
                />
                <p className="text-sm text-muted-foreground">
                  正面牌处于逆位时的减分（负数表示减分）
                </p>
              </div>

              <div className="pt-4 border-t">
                <h4 className="font-medium mb-4">位置权重配置</h4>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>过去位置权重</Label>
                    <Input
                      type="number"
                      step="0.1"
                      value={tarotParams.positionWeightPast}
                      onChange={(e) => setTarotParams({ ...tarotParams, positionWeightPast: Number(e.target.value) })}
                      min={0}
                      max={1}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>现在位置权重</Label>
                    <Input
                      type="number"
                      step="0.1"
                      value={tarotParams.positionWeightPresent}
                      onChange={(e) => setTarotParams({ ...tarotParams, positionWeightPresent: Number(e.target.value) })}
                      min={0}
                      max={1}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>未来位置权重</Label>
                    <Input
                      type="number"
                      step="0.1"
                      value={tarotParams.positionWeightFuture}
                      onChange={(e) => setTarotParams({ ...tarotParams, positionWeightFuture: Number(e.target.value) })}
                      min={0}
                      max={1}
                    />
                  </div>

                  <div className="pt-2 text-sm text-muted-foreground">
                    <p>当前权重总和: {(tarotParams.positionWeightPast + tarotParams.positionWeightPresent + tarotParams.positionWeightFuture).toFixed(2)}</p>
                    <p className="text-xs mt-1">建议权重总和为1.0</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 占星骰子算法参数 */}
        <TabsContent value="dice" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>占星骰子算法参数</CardTitle>
              <CardDescription>
                调整占星骰子占卜的评分算法参数
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>基础分</Label>
                <Input
                  type="number"
                  value={diceParams.baseScore}
                  onChange={(e) => setDiceParams({ ...diceParams, baseScore: Number(e.target.value) })}
                  min={0}
                  max={100}
                />
                <p className="text-sm text-muted-foreground">
                  所有骰子组合的起始分数
                </p>
              </div>

              <div className="space-y-2">
                <Label>吉利行星加分</Label>
                <Input
                  type="number"
                  value={diceParams.favorablePlanetBonus}
                  onChange={(e) => setDiceParams({ ...diceParams, favorablePlanetBonus: Number(e.target.value) })}
                  min={-50}
                  max={50}
                />
                <p className="text-sm text-muted-foreground">
                  木星、金星等吉利行星的加分
                </p>
              </div>

              <div className="space-y-2">
                <Label>凶险行星减分</Label>
                <Input
                  type="number"
                  value={diceParams.unfavorablePlanetPenalty}
                  onChange={(e) => setDiceParams({ ...diceParams, unfavorablePlanetPenalty: Number(e.target.value) })}
                  min={-50}
                  max={50}
                />
                <p className="text-sm text-muted-foreground">
                  土星、火星等凶险行星的减分（负数表示减分）
                </p>
              </div>

              <div className="space-y-2">
                <Label>吉利宫位加分</Label>
                <Input
                  type="number"
                  value={diceParams.favorableHouseBonus}
                  onChange={(e) => setDiceParams({ ...diceParams, favorableHouseBonus: Number(e.target.value) })}
                  min={-50}
                  max={50}
                />
                <p className="text-sm text-muted-foreground">
                  2、5、8、11宫等吉利宫位的加分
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

      {/* 预设模板选择对话框 */}
      <Dialog open={showTemplateDialog} onOpenChange={setShowTemplateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>选择预设模板</DialogTitle>
            <DialogDescription>
              选择一个预设模板应用到当前配置。注意：这将覆盖所有现有的算法参数配置。
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>选择模板</Label>
              <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
                <SelectTrigger>
                  <SelectValue placeholder="请选择一个模板" />
                </SelectTrigger>
                <SelectContent>
                  {templates?.map((template) => (
                    <SelectItem key={template.id} value={template.id}>
                      {template.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* 模板详情 */}
            {selectedTemplate && templates && (
              <div className="rounded-lg border p-4 space-y-2">
                <h4 className="font-medium">
                  {templates.find(t => t.id === selectedTemplate)?.name}
                </h4>
                <p className="text-sm text-muted-foreground">
                  {templates.find(t => t.id === selectedTemplate)?.description}
                </p>
                <div className="text-xs text-muted-foreground mt-2">
                  将更新 {Object.keys(templates.find(t => t.id === selectedTemplate)?.configs || {}).length} 个配置项
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowTemplateDialog(false)}
            >
              取消
            </Button>
            <Button
              onClick={handleApplyTemplate}
              disabled={!selectedTemplate || applyTemplateMutation.isPending}
            >
              {applyTemplateMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              应用模板
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
