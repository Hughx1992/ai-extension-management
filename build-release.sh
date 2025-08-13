#!/bin/bash

# AI书签管理器 - 发布版本构建脚本
# 用于创建Chrome Web Store发布包

set -e  # 遇到错误立即退出

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 版本信息
VERSION="1.0.0"
BUILD_DIR="release-build"
PACKAGE_NAME="ai-bookmark-manager-v${VERSION}"

echo -e "${BLUE}🚀 开始构建AI书签管理器发布版本 v${VERSION}${NC}"

# 清理之前的构建
if [ -d "$BUILD_DIR" ]; then
    echo -e "${YELLOW}🧹 清理之前的构建目录...${NC}"
    rm -rf "$BUILD_DIR"
fi

# 创建构建目录
echo -e "${BLUE}📁 创建构建目录...${NC}"
mkdir -p "$BUILD_DIR/$PACKAGE_NAME"

# 复制必要文件
echo -e "${BLUE}📋 复制扩展文件...${NC}"

# 核心文件
cp manifest.json "$BUILD_DIR/$PACKAGE_NAME/"

# 图标文件
cp -r icons "$BUILD_DIR/$PACKAGE_NAME/"

# 背景脚本
cp -r background "$BUILD_DIR/$PACKAGE_NAME/"

# 内容脚本
cp -r content "$BUILD_DIR/$PACKAGE_NAME/"

# 弹窗界面
cp -r popup "$BUILD_DIR/$PACKAGE_NAME/"

# 选项页面
cp -r options "$BUILD_DIR/$PACKAGE_NAME/"

# 仪表板
cp -r dashboard "$BUILD_DIR/$PACKAGE_NAME/"

# 工具类
cp -r utils "$BUILD_DIR/$PACKAGE_NAME/"

# 文档文件（发布版本需要）
cp PRIVACY_POLICY.md "$BUILD_DIR/$PACKAGE_NAME/"
cp 完整使用指南.md "$BUILD_DIR/$PACKAGE_NAME/README.md"

echo -e "${GREEN}✅ 文件复制完成${NC}"

# 清理开发文件
echo -e "${BLUE}🧹 清理开发文件...${NC}"

cd "$BUILD_DIR/$PACKAGE_NAME"

# 删除测试文件
rm -f test-*.html
rm -f create-*.html

# 删除开发文档
rm -f 技术文档.md
rm -f STORE_DESCRIPTION.md
rm -f RELEASE_CHECKLIST.md

# 删除构建脚本
rm -f build-release.sh

# 删除隐藏文件
find . -name ".*" -type f -delete

# 删除备份文件
find . -name "*~" -type f -delete
find . -name "*.bak" -type f -delete

cd ../..

echo -e "${GREEN}✅ 开发文件清理完成${NC}"

# 验证关键文件
echo -e "${BLUE}🔍 验证关键文件...${NC}"

REQUIRED_FILES=(
    "manifest.json"
    "icons/icon16.png"
    "icons/icon48.png"
    "icons/icon128.png"
    "background/service-worker-minimal.js"
    "popup/popup-test.html"
    "popup/popup-test.js"
    "dashboard/analysis-dashboard.html"
    "dashboard/dashboard.js"
    "PRIVACY_POLICY.md"
)

MISSING_FILES=()

for file in "${REQUIRED_FILES[@]}"; do
    if [ ! -f "$BUILD_DIR/$PACKAGE_NAME/$file" ]; then
        MISSING_FILES+=("$file")
    fi
done

if [ ${#MISSING_FILES[@]} -ne 0 ]; then
    echo -e "${RED}❌ 缺少必要文件:${NC}"
    for file in "${MISSING_FILES[@]}"; do
        echo -e "${RED}  - $file${NC}"
    done
    exit 1
fi

echo -e "${GREEN}✅ 关键文件验证通过${NC}"

# 检查文件大小
echo -e "${BLUE}📊 检查包大小...${NC}"
PACKAGE_SIZE=$(du -sh "$BUILD_DIR/$PACKAGE_NAME" | cut -f1)
echo -e "${BLUE}📦 包大小: $PACKAGE_SIZE${NC}"

# 创建ZIP包
echo -e "${BLUE}📦 创建ZIP发布包...${NC}"
cd "$BUILD_DIR"
zip -r "${PACKAGE_NAME}.zip" "$PACKAGE_NAME" -q

ZIP_SIZE=$(du -sh "${PACKAGE_NAME}.zip" | cut -f1)
echo -e "${GREEN}✅ ZIP包创建完成: ${PACKAGE_NAME}.zip ($ZIP_SIZE)${NC}"

cd ..

# 生成构建报告
echo -e "${BLUE}📋 生成构建报告...${NC}"

REPORT_FILE="$BUILD_DIR/build-report.txt"
cat > "$REPORT_FILE" << EOF
AI书签管理器 构建报告
========================

版本: v${VERSION}
构建时间: $(date)
构建目录: ${BUILD_DIR}/${PACKAGE_NAME}

文件统计:
- 总文件数: $(find "$BUILD_DIR/$PACKAGE_NAME" -type f | wc -l)
- 总目录数: $(find "$BUILD_DIR/$PACKAGE_NAME" -type d | wc -l)
- 包大小: $PACKAGE_SIZE
- ZIP大小: $ZIP_SIZE

包含的主要组件:
✅ 扩展清单 (manifest.json)
✅ 图标文件 (icons/)
✅ 背景脚本 (background/)
✅ 内容脚本 (content/)
✅ 弹窗界面 (popup/)
✅ 选项页面 (options/)
✅ 数据仪表板 (dashboard/)
✅ 工具类库 (utils/)
✅ 隐私政策 (PRIVACY_POLICY.md)
✅ 使用指南 (README.md)

发布清单:
□ 上传到Chrome Web Store
□ 填写商店信息
□ 上传截图和图标
□ 提交审核

注意事项:
- 确保所有API密钥由用户自行配置
- 检查权限申请的合理性
- 验证隐私政策的完整性
- 测试所有核心功能

EOF

echo -e "${GREEN}✅ 构建报告已生成: $REPORT_FILE${NC}"

# 最终提示
echo -e "${GREEN}🎉 发布版本构建完成!${NC}"
echo -e "${BLUE}📦 发布包位置: ${BUILD_DIR}/${PACKAGE_NAME}.zip${NC}"
echo -e "${BLUE}📋 构建报告: $REPORT_FILE${NC}"
echo ""
echo -e "${YELLOW}📝 下一步操作:${NC}"
echo -e "${YELLOW}1. 测试发布包的所有功能${NC}"
echo -e "${YELLOW}2. 准备Chrome Web Store截图${NC}"
echo -e "${YELLOW}3. 注册Chrome Web Store开发者账户${NC}"
echo -e "${YELLOW}4. 上传扩展包并填写商店信息${NC}"
echo -e "${YELLOW}5. 提交审核${NC}"
echo ""
echo -e "${BLUE}🔗 有用链接:${NC}"
echo -e "${BLUE}- Chrome Web Store: https://chrome.google.com/webstore/devconsole/${NC}"
echo -e "${BLUE}- 开发者文档: https://developer.chrome.com/docs/extensions/${NC}"
echo -e "${BLUE}- 发布指南: https://developer.chrome.com/docs/webstore/publish/${NC}"
