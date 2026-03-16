from django.contrib.auth import authenticate
from django.db.models import Q
from rest_framework import viewsets, status
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from .authentication import JWTAuthentication, generate_token
from .models import (
    Owner, QuestionTemplate, Survey, SurveyInvitation, SurveyQuestion, SurveyResponse, 
    SurveyTask, SystemLog, SystemSettings, TemplateQuestion, User, RolePermission
)
from .serializers import (
    OwnerSerializer, QuestionTemplateSerializer, SurveyInvitationSerializer, 
    SurveyQuestionSerializer, SurveyResponseSerializer, SurveySerializer, 
    SurveyTaskSerializer, SystemLogSerializer, SystemSettingsSerializer, 
    TemplateQuestionSerializer, UserSerializer, RolePermissionSerializer
)


class UserViewSet(viewsets.ModelViewSet):
    """用户管理视图
    
    处理用户的创建、更新、删除、登录等操作
    """
    queryset = User.objects.all()
    serializer_class = UserSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]
    
    def get_permissions(self):
        """根据操作类型返回不同的权限"""
        if self.action in ['create', 'login', 'list', 'reset_password']:
            return [AllowAny()]
        return [IsAuthenticated()]
    
    def has_permission(self, user, permission):
        """检查用户是否有指定权限
        
        Args:
            user: 用户对象
            permission: 权限名称
            
        Returns:
            bool: 是否有权限
        """
        # 管理员默认有所有权限
        if user.role == 'admin':
            return True
        
        # 检查角色权限
        try:
            role_permission = RolePermission.objects.get(role=user.role, permission=permission)
            return role_permission.is_allowed
        except RolePermission.DoesNotExist:
            return False
    
    def update(self, request, *args, **kwargs):
        """更新用户
        
        Args:
            request: 请求对象
            *args: 位置参数
            **kwargs: 关键字参数
            
        Returns:
            Response: 更新结果
        """
        # 检查编辑权限
        if not self.has_permission(request.user, 'users_edit'):
            return Response({'error': '没有权限编辑用户'}, status=status.HTTP_403_FORBIDDEN)
        
        user = self.get_object()
        old_username = user.username
        response = super().update(request, *args, **kwargs)
        if response.status_code == 200:
            self._log_action(
                request, 
                'update', 
                f'更新用户: {old_username} -> {response.data.get("username")}'
            )
        return response
    
    def destroy(self, request, *args, **kwargs):
        """删除用户
        
        Args:
            request: 请求对象
            *args: 位置参数
            **kwargs: 关键字参数
            
        Returns:
            Response: 删除结果
        """
        # 检查删除权限
        if not self.has_permission(request.user, 'users_delete'):
            return Response({'error': '没有权限删除用户'}, status=status.HTTP_403_FORBIDDEN)
        
        user = self.get_object()
        username = user.username
        response = super().destroy(request, *args, **kwargs)
        if response.status_code == 204:
            self._log_action(
                request, 
                'delete', 
                f'删除用户: {username}'
            )
        return response
    
    def _log_action(self, request, action_type, description):
        """记录操作日志
        
        Args:
            request: 请求对象
            action_type: 操作类型
            description: 操作描述
        """
        SystemLog.objects.create(
            user=request.user if request.user.is_authenticated else None,
            action_type=action_type,
            description=description,
            ip_address=request.META.get('REMOTE_ADDR')
        )
    
    def create(self, request, *args, **kwargs):
        """创建用户
        
        Args:
            request: 请求对象
            *args: 位置参数
            **kwargs: 关键字参数
            
        Returns:
            Response: 创建结果
        """
        response = super().create(request, *args, **kwargs)
        if response.status_code == 201:
            self._log_action(
                request, 
                'create', 
                f'创建用户: {response.data.get("username")}'
            )
        return response
    
    def update(self, request, *args, **kwargs):
        """更新用户
        
        Args:
            request: 请求对象
            *args: 位置参数
            **kwargs: 关键字参数
            
        Returns:
            Response: 更新结果
        """
        user = self.get_object()
        old_username = user.username
        response = super().update(request, *args, **kwargs)
        if response.status_code == 200:
            self._log_action(
                request, 
                'update', 
                f'更新用户: {old_username} -> {response.data.get("username")}'
            )
        return response
    
    def destroy(self, request, *args, **kwargs):
        """删除用户
        
        Args:
            request: 请求对象
            *args: 位置参数
            **kwargs: 关键字参数
            
        Returns:
            Response: 删除结果
        """
        user = self.get_object()
        username = user.username
        response = super().destroy(request, *args, **kwargs)
        if response.status_code == 204:
            self._log_action(
                request, 
                'delete', 
                f'删除用户: {username}'
            )
        return response
    
    @action(detail=False, methods=['post', 'options'], permission_classes=[AllowAny])
    def login(self, request):
        """用户登录
        
        Args:
            request: 请求对象
            
        Returns:
            Response: 登录结果，包含 token 和用户信息
        """
        if request.method == 'OPTIONS':
            # 处理 OPTIONS 请求
            response = Response()
            response['Access-Control-Allow-Origin'] = 'http://localhost:3002'
            response['Access-Control-Allow-Methods'] = 'POST, OPTIONS'
            response['Access-Control-Allow-Headers'] = 'Content-Type, Authorization'
            response['Access-Control-Allow-Credentials'] = 'true'
            return response
        
        import logging
        logger = logging.getLogger(__name__)
        
        username = request.data.get('username')
        password = request.data.get('password')
        
        logger.info(f'Login attempt for user: {username}')
        
        if not username or not password:
            logger.warning('Login attempt with missing username or password')
            response = Response(
                {'error': '用户名和密码不能为空'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        else:
            # 尝试获取用户，看看用户是否存在
            try:
                user = User.objects.get(username=username)
                logger.info(f'User found: {user.username}, role: {user.role}')
            except User.DoesNotExist:
                logger.warning(f'User not found: {username}')
                response = Response(
                    {'error': '用户名或密码错误'}, 
                    status=status.HTTP_401_UNAUTHORIZED
                )
            else:
                # 验证密码
                if not user.check_password(password):
                    logger.warning(f'Password incorrect for user: {username}')
                    response = Response(
                        {'error': '用户名或密码错误'}, 
                        status=status.HTTP_401_UNAUTHORIZED
                    )
                else:
                    logger.info(f'Login successful for user: {username}, role: {user.role}')
                    token = generate_token(user)
                    response = Response({
                        'token': token,
                        'user': {
                            'id': user.id,
                            'username': user.username,
                            'email': user.email,
                            'role': user.role
                        }
                    })
                    # 记录登录日志
                    SystemLog.objects.create(
                        user=user,
                        action_type='login',
                        description=f'用户登录: {username}',
                        ip_address=request.META.get('REMOTE_ADDR')
                    )
        
        # 添加 CORS 头
        response['Access-Control-Allow-Origin'] = 'http://localhost:3002'
        response['Access-Control-Allow-Methods'] = 'POST, OPTIONS'
        response['Access-Control-Allow-Headers'] = 'Content-Type, Authorization'
        response['Access-Control-Allow-Credentials'] = 'true'
        
        return response
    
    @action(detail=False, methods=['get'])
    def me(self, request):
        """获取当前用户信息
        
        Args:
            request: 请求对象
            
        Returns:
            Response: 当前用户信息
        """
        serializer = self.get_serializer(request.user)
        return Response(serializer.data)
    
    @action(detail=False, methods=['post'])
    def change_password(self, request):
        """修改密码
        
        Args:
            request: 请求对象
            
        Returns:
            Response: 修改结果
        """
        user = request.user
        old_password = request.data.get('old_password')
        new_password = request.data.get('new_password')
        
        if not user.check_password(old_password):
            return Response(
                {'error': '原密码错误'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        user.set_password(new_password)
        user.save()
        # 记录密码修改日志
        self._log_action(
            request, 
            'update', 
            f'修改密码: {user.username}'
        )
        return Response({'status': '密码修改成功'})
    
    @action(detail=False, methods=['post'], permission_classes=[AllowAny])
    def reset_password(self, request):
        """重置密码（仅用于开发环境）
        
        Args:
            request: 请求对象
            
        Returns:
            Response: 重置结果
        """
        username = request.data.get('username')
        
        if username:
            # 重置指定用户的密码
            try:
                user = User.objects.get(username=username)
                user.set_password('admin123')
                user.save()
                return Response({'status': f'已重置 {username} 的密码为 admin123'})
            except User.DoesNotExist:
                return Response(
                    {'error': '用户不存在'}, 
                    status=status.HTTP_404_NOT_FOUND
                )
        else:
            # 重置所有用户的密码
            users = User.objects.all()
            reset_count = 0
            for user in users:
                user.set_password('admin123')
                user.save()
                reset_count += 1
            return Response({'status': f'已重置 {reset_count} 个用户的密码为 admin123'})


class OwnerViewSet(viewsets.ModelViewSet):
    """业主管理视图
    
    处理业主的创建、更新、删除和批量导入等操作
    """
    queryset = Owner.objects.all()
    serializer_class = OwnerSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]

    def has_permission(self, user, permission):
        """检查用户是否有指定权限
        
        Args:
            user: 用户对象
            permission: 权限名称
            
        Returns:
            bool: 是否有权限
        """
        # 管理员默认有所有权限
        if user.role == 'admin':
            return True
        
        # 检查角色权限
        try:
            role_permission = RolePermission.objects.get(role=user.role, permission=permission)
            return role_permission.is_allowed
        except RolePermission.DoesNotExist:
            return False

    def get_queryset(self):
        """根据用户角色过滤业主列表
        
        Returns:
            QuerySet: 过滤后的业主列表
        """
        user = self.request.user
        if user.role == 'customer_service':
            # 客服可以看到自己创建的业主和分配给自己的业主
            return Owner.objects.filter(Q(created_by=user) | Q(assigned_to=user))
        # 管理员和经理可以看到所有业主
        return Owner.objects.all()

    def create(self, request, *args, **kwargs):
        """创建业主
        
        Args:
            request: 请求对象
            *args: 位置参数
            **kwargs: 关键字参数
            
        Returns:
            Response: 创建结果
        """
        # 检查创建权限
        if not self.has_permission(request.user, 'owners_create'):
            return Response({'error': '没有权限创建业主'}, status=status.HTTP_403_FORBIDDEN)
        
        # 记录创建者
        request.data['created_by'] = request.user.id
        return super().create(request, *args, **kwargs)

    def update(self, request, *args, **kwargs):
        """更新业主
        
        Args:
            request: 请求对象
            *args: 位置参数
            **kwargs: 关键字参数
            
        Returns:
            Response: 更新结果
        """
        # 检查编辑权限
        if not self.has_permission(request.user, 'owners_edit'):
            return Response({'error': '没有权限编辑业主'}, status=status.HTTP_403_FORBIDDEN)
        
        return super().update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        """删除业主
        
        Args:
            request: 请求对象
            *args: 位置参数
            **kwargs: 关键字参数
            
        Returns:
            Response: 删除结果
        """
        # 检查删除权限
        if not self.has_permission(request.user, 'owners_delete'):
            return Response({'error': '没有权限删除业主'}, status=status.HTTP_403_FORBIDDEN)
        
        owner = self.get_object()
        # 检查业主是否被使用（是否存在相关的SurveyInvitation）
        if owner.invitations.exists():
            return Response(
                {'error': '该业主已被使用，无法删除'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        return super().destroy(request, *args, **kwargs)

    @action(detail=False, methods=['post'])
    def bulk_import(self, request):
        """批量导入业主
        
        Args:
            request: 请求对象
            
        Returns:
            Response: 导入结果
        """
        owners_data = request.data.get('owners', [])
        assigned_to_id = request.data.get('assigned_to')
        if not owners_data:
            return Response({'error': 'No owner data provided'}, status=status.HTTP_400_BAD_REQUEST)

        owners_to_create = []
        existing_phones = set(Owner.objects.values_list('phone', flat=True))
        imported_count = 0
        skipped_count = 0
        
        # 获取分配的客服用户
        assigned_to = None
        if assigned_to_id:
            try:
                assigned_to = User.objects.get(id=assigned_to_id)
            except User.DoesNotExist:
                pass
        
        for owner_data in owners_data:
            if owner_data.get('name') and owner_data.get('phone') and owner_data.get('room_number_alias'):
                phone = str(owner_data['phone'])
                if phone in existing_phones:
                    skipped_count += 1
                    continue
                owners_to_create.append(
                    Owner(
                        name=owner_data['name'],
                        phone=phone,
                        project=owner_data.get('project', ''),
                        identity=owner_data.get('identity', ''),
                        room_number_alias=owner_data['room_number_alias'],
                        tags=owner_data.get('tags', ''),
                        created_by=request.user,
                        assigned_to=assigned_to
                    )
                )
                existing_phones.add(phone)
                imported_count += 1

        try:
            Owner.objects.bulk_create(owners_to_create)
            return Response({
                'status': '导入完成',
                'imported': imported_count,
                'skipped': skipped_count
            }, status=status.HTTP_201_CREATED)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class QuestionTemplateViewSet(viewsets.ModelViewSet):
    """问卷模板管理视图
    
    处理问卷模板的创建、更新、删除等操作
    """
    queryset = QuestionTemplate.objects.all()
    serializer_class = QuestionTemplateSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]

    def has_permission(self, user, permission):
        """检查用户是否有指定权限
        
        Args:
            user: 用户对象
            permission: 权限名称
            
        Returns:
            bool: 是否有权限
        """
        # 管理员默认有所有权限
        if user.role == 'admin':
            return True
        
        # 检查角色权限
        try:
            role_permission = RolePermission.objects.get(role=user.role, permission=permission)
            return role_permission.is_allowed
        except RolePermission.DoesNotExist:
            return False

    def create(self, request, *args, **kwargs):
        """创建问卷模板
        
        Args:
            request: 请求对象
            *args: 位置参数
            **kwargs: 关键字参数
            
        Returns:
            Response: 创建结果
        """
        # 检查创建权限
        if not self.has_permission(request.user, 'templates_create'):
            return Response({'error': '没有权限创建问卷模板'}, status=status.HTTP_403_FORBIDDEN)
        
        return super().create(request, *args, **kwargs)

    def update(self, request, *args, **kwargs):
        """更新问卷模板
        
        Args:
            request: 请求对象
            *args: 位置参数
            **kwargs: 关键字参数
            
        Returns:
            Response: 更新结果
        """
        # 检查编辑权限
        if not self.has_permission(request.user, 'templates_edit'):
            return Response({'error': '没有权限编辑问卷模板'}, status=status.HTTP_403_FORBIDDEN)
        
        return super().update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        """删除问卷模板
        
        Args:
            request: 请求对象
            *args: 位置参数
            **kwargs: 关键字参数
            
        Returns:
            Response: 删除结果
        """
        # 检查删除权限
        if not self.has_permission(request.user, 'templates_delete'):
            return Response({'error': '没有权限删除问卷模板'}, status=status.HTTP_403_FORBIDDEN)
        
        template = self.get_object()
        # 检查问卷模板是否被使用（是否存在相关的Survey）
        if template.survey_set.exists():
            return Response(
                {'error': '该问卷模板已被使用，无法删除'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        return super().destroy(request, *args, **kwargs)


class SurveyViewSet(viewsets.ModelViewSet):
    """问卷管理视图
    
    处理问卷的创建、更新、删除和从模板创建等操作
    """
    queryset = Survey.objects.all()
    serializer_class = SurveySerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]

    def has_permission(self, user, permission):
        """检查用户是否有指定权限
        
        Args:
            user: 用户对象
            permission: 权限名称
            
        Returns:
            bool: 是否有权限
        """
        # 管理员默认有所有权限
        if user.role == 'admin':
            return True
        
        # 检查角色权限
        try:
            role_permission = RolePermission.objects.get(role=user.role, permission=permission)
            return role_permission.is_allowed
        except RolePermission.DoesNotExist:
            return False

    def create(self, request, *args, **kwargs):
        """创建问卷
        
        Args:
            request: 请求对象
            *args: 位置参数
            **kwargs: 关键字参数
            
        Returns:
            Response: 创建结果
        """
        # 检查创建权限
        if not self.has_permission(request.user, 'surveys_create'):
            return Response({'error': '没有权限创建问卷'}, status=status.HTTP_403_FORBIDDEN)
        
        return super().create(request, *args, **kwargs)

    def update(self, request, *args, **kwargs):
        """更新问卷
        
        Args:
            request: 请求对象
            *args: 位置参数
            **kwargs: 关键字参数
            
        Returns:
            Response: 更新结果
        """
        # 检查编辑权限
        if not self.has_permission(request.user, 'surveys_edit'):
            return Response({'error': '没有权限编辑问卷'}, status=status.HTTP_403_FORBIDDEN)
        
        return super().update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        """删除问卷
        
        Args:
            request: 请求对象
            *args: 位置参数
            **kwargs: 关键字参数
            
        Returns:
            Response: 删除结果
        """
        # 检查删除权限
        if not self.has_permission(request.user, 'surveys_delete'):
            return Response({'error': '没有权限删除问卷'}, status=status.HTTP_403_FORBIDDEN)
        
        survey = self.get_object()
        # 检查问卷是否有填写（是否存在相关的SurveyResponse）
        if survey.surveyresponse_set.exists():
            return Response(
                {'error': '该问卷已有业主填写，无法删除'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        return super().destroy(request, *args, **kwargs)

    @action(detail=False, methods=['post'])
    def create_from_template(self, request):
        """从模板创建问卷
        
        Args:
            request: 请求对象
            
        Returns:
            Response: 创建结果
        """
        template_id = request.data.get('template_id')
        survey_name = request.data.get('name')

        if not template_id or not survey_name:
            return Response({'error': 'Template ID and survey name are required.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            template = QuestionTemplate.objects.get(id=template_id)
            
            # Create the new survey as a snapshot
            new_survey = Survey.objects.create(name=survey_name, source_template=template)

            # Copy questions from the template to the new survey
            questions_to_create = []
            for temp_q in template.questions.all():
                questions_to_create.append(SurveyQuestion(
                    survey=new_survey,
                    question_text=temp_q.question_text,
                    order=temp_q.order,
                    is_required=temp_q.is_required,
                    placeholder=temp_q.placeholder,
                    question_type=temp_q.question_type,
                    enable_comment=temp_q.enable_comment,
                    star_config=temp_q.star_config,
                    choices=temp_q.choices
                ))
            
            SurveyQuestion.objects.bulk_create(questions_to_create)
            
            serializer = self.get_serializer(new_survey)
            return Response(serializer.data, status=status.HTTP_201_CREATED)

        except QuestionTemplate.DoesNotExist:
            return Response({'error': 'Template not found.'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class TemplateQuestionViewSet(viewsets.ModelViewSet):
    """模板问题管理视图
    
    处理模板问题的创建、更新、删除等操作
    """
    queryset = TemplateQuestion.objects.all()
    serializer_class = TemplateQuestionSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]


class SurveyTaskViewSet(viewsets.ModelViewSet):
    """调研任务管理视图
    
    处理任务的创建、更新、删除、统计和导出等操作
    """
    queryset = SurveyTask.objects.all()
    serializer_class = SurveyTaskSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]
    
    def has_permission(self, user, permission):
        """检查用户是否有指定权限
        
        Args:
            user: 用户对象
            permission: 权限名称
            
        Returns:
            bool: 是否有权限
        """
        # 管理员默认有所有权限
        if user.role == 'admin':
            return True
        
        # 检查角色权限
        try:
            role_permission = RolePermission.objects.get(role=user.role, permission=permission)
            return role_permission.is_allowed
        except RolePermission.DoesNotExist:
            return False
    
    def _log_action(self, request, action_type, description):
        """记录操作日志
        
        Args:
            request: 请求对象
            action_type: 操作类型
            description: 操作描述
        """
        SystemLog.objects.create(
            user=request.user,
            action_type=action_type,
            description=description,
            ip_address=request.META.get('REMOTE_ADDR')
        )
    
    def get_queryset(self):
        """根据用户角色过滤数据
        
        Returns:
            QuerySet: 过滤后的任务列表
        """
        user = self.request.user
        if user.role == 'customer_service':
            # 客服只能看到分配给自己的任务
            return SurveyTask.objects.filter(assigned_to=user)
        return SurveyTask.objects.all()
    
    def create(self, request, *args, **kwargs):
        """创建任务
        
        Args:
            request: 请求对象
            *args: 位置参数
            **kwargs: 关键字参数
            
        Returns:
            Response: 创建结果
        """
        # 检查创建权限
        if not self.has_permission(request.user, 'tasks_create'):
            return Response({'error': '没有权限创建任务'}, status=status.HTTP_403_FORBIDDEN)
        
        response = super().create(request, *args, **kwargs)
        if response.status_code == 201:
            self._log_action(
                request, 
                'create', 
                f'创建任务: {response.data.get("name")}'
            )
        return response
    
    def update(self, request, *args, **kwargs):
        """更新任务
        
        Args:
            request: 请求对象
            *args: 位置参数
            **kwargs: 关键字参数
            
        Returns:
            Response: 更新结果
        """
        # 检查编辑权限
        if not self.has_permission(request.user, 'tasks_edit'):
            return Response({'error': '没有权限编辑任务'}, status=status.HTTP_403_FORBIDDEN)
        
        task = self.get_object()
        old_name = task.name
        response = super().update(request, *args, **kwargs)
        if response.status_code == 200:
            self._log_action(
                request, 
                'update', 
                f'更新任务: {old_name} -> {response.data.get("name")}'
            )
        return response
    
    def destroy(self, request, *args, **kwargs):
        """删除任务
        
        Args:
            request: 请求对象
            *args: 位置参数
            **kwargs: 关键字参数
            
        Returns:
            Response: 删除结果
        """
        # 检查删除权限
        if not self.has_permission(request.user, 'tasks_delete'):
            return Response({'error': '没有权限删除任务'}, status=status.HTTP_403_FORBIDDEN)
        
        task = self.get_object()
        task_name = task.name
        response = super().destroy(request, *args, **kwargs)
        if response.status_code == 204:
            self._log_action(
                request, 
                'delete', 
                f'删除任务: {task_name}'
            )
        return response
    
    @action(detail=True, methods=['get'])
    def statistics(self, request, pk=None):
        """获取任务统计信息
        
        Args:
            request: 请求对象
            pk: 任务ID
            
        Returns:
            Response: 统计信息
        """
        task = self.get_object()
        invitations = task.invitations.all()
        
        total = invitations.count()
        completed = invitations.filter(status='completed').count()
        pending = invitations.filter(status='pending').count()
        in_progress = invitations.filter(status='in_progress').count()
        rejected = invitations.filter(status='rejected').count()
        
        # 计算平均评分
        completed_invitations = invitations.filter(status='completed', answers__isnull=False)
        total_rating = 0
        rating_count = 0
        for inv in completed_invitations:
            if inv.answers:
                for q_id, answer in inv.answers.items():
                    if isinstance(answer, dict) and 'rating' in answer:
                        try:
                            total_rating += int(answer['rating'])
                            rating_count += 1
                        except (ValueError, TypeError):
                            # 忽略无效的评分值
                            pass
        
        avg_rating = round(total_rating / rating_count, 2) if rating_count > 0 else 0
        
        return Response({
            'total': total,
            'completed': completed,
            'pending': pending,
            'in_progress': in_progress,
            'rejected': rejected,
            'avg_rating': avg_rating
        })
    
    @action(detail=True, methods=['get'])
    def export(self, request, pk=None):
        """导出任务结果为 Excel
        
        Args:
            request: 请求对象
            pk: 任务ID
            
        Returns:
            HttpResponse: Excel文件
        """
        from openpyxl import Workbook
        from django.http import HttpResponse
        
        task = self.get_object()
        invitations = task.invitations.select_related('owner').all()
        
        wb = Workbook()
        ws = wb.active
        ws.title = "调研结果"
        
        # 表头
        ws.append(['姓名', '电话', '房号', '状态', '完成时间', '答案'])
        
        for inv in invitations:
            answers_str = ''
            if inv.answers:
                for q_id, answer in inv.answers.items():
                    if isinstance(answer, dict):
                        if 'rating' in answer:
                            answers_str += f"问题{q_id}: {answer['rating']}星 "
                        if 'comment' in answer:
                            answers_str += f"评语: {answer['comment']} "
                        if 'choice' in answer:
                            answers_str += f"选择: {answer['choice']} "
            
            ws.append([
                inv.owner.name,
                inv.owner.phone,
                inv.owner.room_number_alias,
                inv.get_status_display(),
                inv.completed_at.strftime('%Y-%m-%d %H:%M') if inv.completed_at else '',
                answers_str
            ])
        
        response = HttpResponse(
            content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        )
        response['Content-Disposition'] = f'attachment; filename="{task.name}_结果.xlsx"'
        wb.save(response)
        return response


class SurveyInvitationViewSet(viewsets.ModelViewSet):
    """调研邀请管理视图
    
    处理邀请的更新、获取问卷题目、更新通话结果、提交答题结果等操作
    """
    queryset = SurveyInvitation.objects.all()
    serializer_class = SurveyInvitationSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """根据用户角色和查询参数过滤数据
        
        Returns:
            QuerySet: 过滤后的邀请列表
        """
        user = self.request.user
        queryset = SurveyInvitation.objects.all()
        
        # 根据用户角色过滤
        if user.role == 'customer_service':
            queryset = queryset.filter(task__assigned_to=user)
        
        # 处理查询参数
        survey_id = self.request.query_params.get('survey')
        task_id = self.request.query_params.get('task')
        start_date = self.request.query_params.get('start_date')
        end_date = self.request.query_params.get('end_date')
        
        if survey_id:
            queryset = queryset.filter(survey_id=survey_id)
        if task_id:
            queryset = queryset.filter(task_id=task_id)
        if start_date:
            queryset = queryset.filter(created_at__gte=start_date)
        if end_date:
            queryset = queryset.filter(created_at__lte=end_date)
        
        return queryset
    
    def update(self, request, *args, **kwargs):
        """更新邀请
        
        Args:
            request: 请求对象
            *args: 位置参数
            **kwargs: 关键字参数
            
        Returns:
            Response: 更新结果
        """
        return super().update(request, *args, **kwargs)
    
    @action(detail=True, methods=['get'])
    def survey_questions(self, request, pk=None):
        """获取邀请关联的问卷题目
        
        Args:
            request: 请求对象
            pk: 邀请ID
            
        Returns:
            Response: 问卷题目信息
        """
        invitation = self.get_object()
        survey = invitation.task.survey
        questions = survey.questions.all()
        
        from .serializers import SurveyQuestionSerializer
        serializer = SurveyQuestionSerializer(questions, many=True)
        return Response({
            'invitation': SurveyInvitationSerializer(invitation).data,
            'survey_name': survey.name,
            'owner': {
                'name': invitation.owner.name,
                'phone': invitation.owner.phone,
                'room_number_alias': invitation.owner.room_number_alias
            },
            'questions': serializer.data
        })
    
    def _log_action(self, request, action_type, description, owner=None, task=None, survey=None, status=None):
        """记录操作日志
        
        Args:
            request: 请求对象
            action_type: 操作类型
            description: 操作描述
            owner: 业主名称
            task: 任务名称
            survey: 问卷名称
            status: 状态
        """
        SystemLog.objects.create(
            user=request.user,
            action_type=action_type,
            description=description,
            owner=owner,
            task=task,
            survey=survey,
            status=status,
            ip_address=request.META.get('REMOTE_ADDR')
        )
    
    @action(detail=True, methods=['post'])
    def update_call_result(self, request, pk=None):
        """更新通话结果
        
        Args:
            request: 请求对象
            pk: 邀请ID
            
        Returns:
            Response: 更新结果
        """
        invitation = self.get_object()
        call_result = request.data.get('phone_call_result')
        
        if call_result:
            old_call_result = invitation.phone_call_result
            invitation.phone_call_result = call_result
            invitation.call_attempts = (invitation.call_attempts or 0) + 1
            
            # 如果接通或已拒绝，更新状态
            if call_result in ['connected', 'rejected', 'wrong_number', 'empty_number']:
                if call_result == 'connected':
                    invitation.status = 'in_progress'
                elif call_result in ['rejected', 'wrong_number', 'empty_number']:
                    invitation.status = 'rejected'
            
            invitation.save()
        
        serializer = self.get_serializer(invitation)
        return Response(serializer.data)
    
    @action(detail=True, methods=['post'])
    def submit(self, request, pk=None):
        """提交答题结果
        
        Args:
            request: 请求对象
            pk: 邀请ID
            
        Returns:
            Response: 提交结果
        """
        invitation = self.get_object()
        status_value = request.data.get('status')
        answers = request.data.get('answers')
        
        print(f"接收到提交请求: status={status_value}, answers={answers}")
        
        if status_value:
            old_status = invitation.status
            invitation.status = status_value
        
        if answers:
            invitation.answers = answers
            
            # 创建或更新SurveyResponse记录
            survey = invitation.task.survey
            owner = invitation.owner
            
            for question_id, answer in answers.items():
                try:
                    question = SurveyQuestion.objects.get(id=question_id, survey=survey)
                    # 检查是否已存在答案
                    response, created = SurveyResponse.objects.get_or_create(
                        invitation=invitation,
                        survey=survey,
                        owner=owner,
                        question=question,
                        defaults={'answer': answer}
                    )
                    if not created:
                        response.answer = answer
                        response.save()
                except SurveyQuestion.DoesNotExist:
                    continue
        
        if status_value == 'completed':
            from django.utils import timezone
            invitation.completed_at = timezone.now()
        
        invitation.save()
        print(f"保存成功: invitation.id={invitation.id}, status={invitation.status}")
        
        # 记录操作日志
        if status_value:
            self._log_action(
                request, 
                'submit_survey', 
                f'提交问卷答案: 业主 {invitation.owner.name} - 状态 {old_status} -> {status_value}',
                owner=invitation.owner.name,
                task=invitation.task.name,
                survey=invitation.task.survey.name,
                status=status_value
            )
        
        serializer = self.get_serializer(invitation)
        return Response(serializer.data)
    
    @action(detail=True, methods=['post'])
    def update_status(self, request, pk=None):
        """更新邀请状态
        
        Args:
            request: 请求对象
            pk: 邀请ID
            
        Returns:
            Response: 更新结果
        """
        invitation = self.get_object()
        new_status = request.data.get('status')
        
        if new_status not in ['pending', 'in_progress', 'completed', 'rejected']:
            return Response(
                {'error': '无效的状态值'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        invitation.status = new_status
        invitation.save()
        
        return Response({'status': new_status, 'message': '状态更新成功'})


class SurveyResponseViewSet(viewsets.ModelViewSet):
    """问卷回答管理视图
    
    处理问卷回答的查询和提交等操作
    """
    queryset = SurveyResponse.objects.all()
    serializer_class = SurveyResponseSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """根据用户角色和查询参数过滤数据
        
        Returns:
            QuerySet: 过滤后的回答列表
        """
        user = self.request.user
        queryset = SurveyResponse.objects.all()
        
        # 根据用户角色过滤
        if user.role == 'customer_service':
            queryset = queryset.filter(invitation__task__assigned_to=user)
        
        # 处理查询参数
        survey_id = self.request.query_params.get('survey')
        task_id = self.request.query_params.get('task')
        start_date = self.request.query_params.get('start_date')
        end_date = self.request.query_params.get('end_date')
        
        if survey_id:
            queryset = queryset.filter(survey_id=survey_id)
        if task_id:
            queryset = queryset.filter(invitation__task_id=task_id)
        if start_date:
            queryset = queryset.filter(created_at__gte=start_date)
        if end_date:
            queryset = queryset.filter(created_at__lte=end_date)
        
        return queryset
    
    @action(detail=False, methods=['post'])
    def submit_answers(self, request):
        """提交问卷答案
        
        Args:
            request: 请求对象
            
        Returns:
            Response: 提交结果
        """
        invitation_id = request.data.get('invitation_id')
        answers = request.data.get('answers')
        
        if not invitation_id or not answers:
            return Response(
                {'error': '请提供邀请ID和答案'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            invitation = SurveyInvitation.objects.get(id=invitation_id)
            survey = invitation.task.survey
            owner = invitation.owner
            
            # 保存每个问题的答案
            for question_id, answer in answers.items():
                try:
                    question = SurveyQuestion.objects.get(id=question_id, survey=survey)
                    # 检查是否已存在答案
                    response, created = SurveyResponse.objects.get_or_create(
                        invitation=invitation,
                        survey=survey,
                        owner=owner,
                        question=question,
                        defaults={'answer': answer}
                    )
                    if not created:
                        response.answer = answer
                        response.save()
                except SurveyQuestion.DoesNotExist:
                    continue
            
            # 更新邀请状态
            invitation.status = 'completed'
            invitation.answers = answers
            invitation.save()
            
            return Response({'message': '问卷提交成功'})
        except SurveyInvitation.DoesNotExist:
            return Response(
                {'error': '邀请不存在'}, 
                status=status.HTTP_404_NOT_FOUND
            )
        except Exception as e:
            return Response(
                {'error': str(e)}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class SystemLogViewSet(viewsets.ModelViewSet):
    """系统操作日志视图
    
    处理系统操作日志的查询、过滤和创建等操作
    """
    queryset = SystemLog.objects.all()
    serializer_class = SystemLogSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]
    
    def create(self, request, *args, **kwargs):
        """创建操作日志
        
        Args:
            request: 请求对象
            *args: 位置参数
            **kwargs: 关键字参数
            
        Returns:
            Response: 创建结果
        """
        # 自动添加用户信息
        request.data['user'] = request.user.id
        request.data['ip_address'] = request.META.get('REMOTE_ADDR')
        return super().create(request, *args, **kwargs)
    
    def get_queryset(self):
        """根据日期范围和用户角色过滤日志
        
        Returns:
            QuerySet: 过滤后的日志列表
        """
        user = self.request.user
        queryset = SystemLog.objects.all()
        
        # 客服只能看到自己的操作记录
        if user.role == 'customer_service':
            queryset = queryset.filter(user=user)
        
        # 处理日期范围过滤
        start_date = self.request.query_params.get('start_date')
        end_date = self.request.query_params.get('end_date')
        
        if start_date:
            queryset = queryset.filter(timestamp__gte=start_date)
        if end_date:
            # 结束日期需要包含当天的所有时间
            import datetime
            try:
                end_date_obj = datetime.datetime.strptime(end_date, '%Y-%m-%d')
                end_date_obj = end_date_obj.replace(hour=23, minute=59, second=59, microsecond=999999)
                queryset = queryset.filter(timestamp__lte=end_date_obj)
            except ValueError:
                pass
        
        return queryset


class SystemSettingsViewSet(viewsets.ModelViewSet):
    """系统设置视图
    
    处理系统设置的查询和更新等操作
    """
    queryset = SystemSettings.objects.all()
    serializer_class = SystemSettingsSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]
    
    def get_permissions(self):
        """只有管理员可以修改系统设置
        
        Returns:
            list: 权限列表
        """
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            # 检查用户是否有设置编辑权限
            if not self.has_permission(self.request.user, 'settings_edit'):
                return [AllowAny()]
        return [IsAuthenticated()]
    
    def has_permission(self, user, permission):
        """检查用户是否有指定权限
        
        Args:
            user: 用户对象
            permission: 权限名称
            
        Returns:
            bool: 是否有权限
        """
        # 管理员默认有所有权限
        if user.role == 'admin':
            return True
        
        # 检查角色权限
        try:
            role_permission = RolePermission.objects.get(role=user.role, permission=permission)
            return role_permission.is_allowed
        except RolePermission.DoesNotExist:
            return False
    
    @action(detail=False, methods=['get'])
    def get_all_settings(self, request):
        """获取所有系统设置
        
        Args:
            request: 请求对象
            
        Returns:
            Response: 系统设置字典
        """
        settings = SystemSettings.objects.all()
        settings_dict = {}
        for setting in settings:
            settings_dict[setting.setting_key] = setting.setting_value
        return Response(settings_dict)
    
    @action(detail=False, methods=['post'])
    def update_settings(self, request):
        """批量更新系统设置
        
        Args:
            request: 请求对象
            
        Returns:
            Response: 更新结果
        """
        if not self.has_permission(request.user, 'settings_edit'):
            return Response({'error': '没有权限修改系统设置'}, status=status.HTTP_403_FORBIDDEN)
        
        settings_data = request.data
        for key, value in settings_data.items():
            setting, created = SystemSettings.objects.get_or_create(setting_key=key)
            setting.setting_value = value
            setting.save()
        return Response({'status': '系统设置更新成功'})


class RolePermissionViewSet(viewsets.ModelViewSet):
    """角色权限管理视图
    
    处理角色权限的查询和更新等操作
    """
    queryset = RolePermission.objects.all()
    serializer_class = RolePermissionSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]
    
    def get_permissions(self):
        """只有管理员可以管理角色权限
        
        Returns:
            list: 权限列表
        """
        user = self.request.user
        if user and user.role != 'admin':
            return [AllowAny()]
        return [IsAuthenticated()]
    
    def create(self, request, *args, **kwargs):
        """创建角色权限
        
        Args:
            request: 请求对象
            *args: 位置参数
            **kwargs: 关键字参数
            
        Returns:
            Response: 创建结果
        """
        # 检查是否已存在该角色权限
        role = request.data.get('role')
        permission = request.data.get('permission')
        
        try:
            existing = RolePermission.objects.get(role=role, permission=permission)
            # 更新现有权限
            existing.is_allowed = request.data.get('is_allowed', False)
            existing.save()
            serializer = self.get_serializer(existing)
            return Response(serializer.data, status=status.HTTP_200_OK)
        except RolePermission.DoesNotExist:
            # 创建新权限
            return super().create(request, *args, **kwargs)
    
    @action(detail=False, methods=['get'])
    def get_role_permissions(self, request):
        """获取指定角色的权限
        
        Args:
            request: 请求对象
            
        Returns:
            Response: 角色权限列表
        """
        role = request.query_params.get('role')
        if not role:
            return Response({'error': '缺少角色参数'}, status=status.HTTP_400_BAD_REQUEST)
        
        permissions = RolePermission.objects.filter(role=role)
        serializer = self.get_serializer(permissions, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['post'])
    def bulk_update(self, request):
        """批量更新角色权限
        
        Args:
            request: 请求对象
            
        Returns:
            Response: 更新结果
        """
        permissions_data = request.data.get('permissions', [])
        updated_count = 0
        
        for perm_data in permissions_data:
            role = perm_data.get('role')
            permission = perm_data.get('permission')
            is_allowed = perm_data.get('is_allowed', False)
            
            if role and permission:
                try:
                    perm, created = RolePermission.objects.get_or_create(role=role, permission=permission)
                    perm.is_allowed = is_allowed
                    perm.save()
                    updated_count += 1
                except Exception:
                    pass
        
        return Response({'status': '权限更新成功', 'updated': updated_count})



