import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { Loader2, Save, Plus, Edit, Trash2, GripVertical } from "lucide-react";
import { toast } from "sonner";

interface FriendLink {
  id: number;
  name: string;
  url: string;
  description: string | null;
  sortOrder: number;
  isEnabled: boolean;
}

export default function FooterConfig() {
  const [saving, setSaving] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingLink, setEditingLink] = useState<FriendLink | null>(null);

  // 页脚基本配置状态
  const [copyright, setCopyright] = useState("");
  const [beian, setBeian] = useState("");
  const [beianUrl, setBeianUrl] = useState("");

  // 友情链接表单状态
  const [linkName, setLinkName] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [linkDescription, setLinkDescription] = useState("");

  // 获取当前配置
  const { data: config, refetch: refetchConfig } =
    trpc.site.getSiteConfig.useQuery();
  const { data: friendLinks, refetch: refetchLinks } =
    trpc.footer.getAllFriendLinks.useQuery();

  // 更新配置mutation
  const updateConfigMutation = trpc.site.updateSiteConfig.useMutation({
    onSuccess: () => {
      toast.success("保存成功", {
        description: "页脚配置已更新",
      });
      setSaving(false);
      refetchConfig();
    },
    onError: (error) => {
      toast.error("保存失败", {
        description: error.message,
      });
      setSaving(false);
    },
  });

  // 友情链接操作mutations
  const addLinkMutation = trpc.footer.addFriendLink.useMutation({
    onSuccess: () => {
      toast.success("添加成功");
      refetchLinks();
      resetLinkForm();
      setDialogOpen(false);
    },
    onError: (error) => {
      toast.error("添加失败", { description: error.message });
    },
  });

  const updateLinkMutation = trpc.footer.updateFriendLink.useMutation({
    onSuccess: () => {
      toast.success("更新成功");
      refetchLinks();
      resetLinkForm();
      setDialogOpen(false);
    },
    onError: (error) => {
      toast.error("更新失败", { description: error.message });
    },
  });

  const deleteLinkMutation = trpc.footer.deleteFriendLink.useMutation({
    onSuccess: () => {
      toast.success("删除成功");
      refetchLinks();
    },
    onError: (error) => {
      toast.error("删除失败", { description: error.message });
    },
  });

  // 加载配置到表单
  useEffect(() => {
    if (config) {
      setCopyright(config["site.footer_copyright"] || "");
      setBeian(config["site.footer_beian"] || "");
      setBeianUrl(config["site.footer_beian_url"] || "");
    }
  }, [config]);

  // 保存页脚基本配置
  const handleSaveConfig = () => {
    setSaving(true);
    updateConfigMutation.mutate({
      configs: [
        { key: "site.footer_copyright", value: copyright, type: "string" },
        { key: "site.footer_beian", value: beian, type: "string" },
        { key: "site.footer_beian_url", value: beianUrl, type: "url" },
      ],
    });
  };

  // 重置友情链接表单
  const resetLinkForm = () => {
    setLinkName("");
    setLinkUrl("");
    setLinkDescription("");
    setEditingLink(null);
  };

  // 打开编辑对话框
  const handleEditLink = (link: FriendLink) => {
    setEditingLink(link);
    setLinkName(link.name);
    setLinkUrl(link.url);
    setLinkDescription(link.description || "");
    setDialogOpen(true);
  };

  // 保存友情链接
  const handleSaveLink = () => {
    if (!linkName.trim() || !linkUrl.trim()) {
      toast.error("请填写必填项");
      return;
    }

    if (editingLink) {
      // 更新现有链接
      updateLinkMutation.mutate({
        id: editingLink.id,
        name: linkName,
        url: linkUrl,
        description: linkDescription || undefined,
      });
    } else {
      // 添加新链接
      addLinkMutation.mutate({
        name: linkName,
        url: linkUrl,
        description: linkDescription || undefined,
        sortOrder: (friendLinks?.length || 0) * 10,
        isEnabled: true,
      });
    }
  };

  // 删除友情链接
  const handleDeleteLink = (id: number) => {
    if (confirm("确定要删除这个友情链接吗？")) {
      deleteLinkMutation.mutate({ id });
    }
  };

  // 切换启用状态
  const handleToggleEnabled = (link: FriendLink) => {
    updateLinkMutation.mutate({
      id: link.id,
      isEnabled: !link.isEnabled,
    });
  };

  if (!config || !friendLinks) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 页脚基本信息 */}
      <Card>
        <CardHeader>
          <CardTitle>页脚基本信息</CardTitle>
          <CardDescription>配置网站页脚的版权信息和备案号</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="copyright">版权信息</Label>
            <Input
              id="copyright"
              value={copyright}
              onChange={(e) => setCopyright(e.target.value)}
              placeholder="© 2024 LuckyScan. All rights reserved."
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="beian">备案号</Label>
            <Input
              id="beian"
              value={beian}
              onChange={(e) => setBeian(e.target.value)}
              placeholder="京ICP备12345678号"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="beianUrl">备案链接</Label>
            <Input
              id="beianUrl"
              value={beianUrl}
              onChange={(e) => setBeianUrl(e.target.value)}
              placeholder="https://beian.miit.gov.cn/"
            />
          </div>

          <div className="flex justify-end">
            <Button onClick={handleSaveConfig} disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  保存中...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  保存配置
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 友情链接管理 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>友情链接</CardTitle>
              <CardDescription>管理网站页脚的友情链接</CardDescription>
            </div>
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={resetLinkForm}>
                  <Plus className="w-4 h-4 mr-2" />
                  添加链接
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>
                    {editingLink ? "编辑友情链接" : "添加友情链接"}
                  </DialogTitle>
                  <DialogDescription>
                    填写友情链接的基本信息
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="linkName">链接名称 *</Label>
                    <Input
                      id="linkName"
                      value={linkName}
                      onChange={(e) => setLinkName(e.target.value)}
                      placeholder="示例网站"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="linkUrl">链接URL *</Label>
                    <Input
                      id="linkUrl"
                      value={linkUrl}
                      onChange={(e) => setLinkUrl(e.target.value)}
                      placeholder="https://example.com"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="linkDescription">描述（可选）</Label>
                    <Textarea
                      id="linkDescription"
                      value={linkDescription}
                      onChange={(e) => setLinkDescription(e.target.value)}
                      placeholder="链接描述"
                      rows={3}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => {
                      resetLinkForm();
                      setDialogOpen(false);
                    }}
                  >
                    取消
                  </Button>
                  <Button
                    onClick={handleSaveLink}
                    disabled={
                      addLinkMutation.isPending || updateLinkMutation.isPending
                    }
                  >
                    {addLinkMutation.isPending || updateLinkMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        保存中...
                      </>
                    ) : (
                      "保存"
                    )}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          {friendLinks.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              暂无友情链接，点击上方按钮添加
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12"></TableHead>
                  <TableHead>名称</TableHead>
                  <TableHead>URL</TableHead>
                  <TableHead>描述</TableHead>
                  <TableHead className="w-24">状态</TableHead>
                  <TableHead className="w-32">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {friendLinks.map((link) => (
                  <TableRow key={link.id}>
                    <TableCell>
                      <GripVertical className="w-4 h-4 text-muted-foreground cursor-move" />
                    </TableCell>
                    <TableCell className="font-medium">{link.name}</TableCell>
                    <TableCell className="text-sm text-muted-foreground max-w-xs truncate">
                      {link.url}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground max-w-xs truncate">
                      {link.description || "-"}
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={link.isEnabled}
                        onCheckedChange={() => handleToggleEnabled(link)}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEditLink(link)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteLink(link.id)}
                        >
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
