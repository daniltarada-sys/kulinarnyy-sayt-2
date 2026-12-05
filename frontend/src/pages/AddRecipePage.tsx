import { useNavigate } from 'react-router-dom';
import { api, ApiError, type DishPayload } from '../api/client';
import { RecipeForm } from '../components/recipe/RecipeForm';
import { toast } from '../store/toastStore';

export const AddRecipePage = () => {
  const navigate = useNavigate();

  const handleSubmit = async (payload: DishPayload) => {
    try {
      await api.createDish(payload);
      toast.success('Рецепт отправлен на модерацию');
      navigate('/my-recipes');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'Не удалось сохранить рецепт');
    }
  };

  return (
    <RecipeForm
      heading="Новый рецепт"
      subheading="Заполните карточку — после проверки модератором рецепт появится на главной."
      submitLabel="Отправить на модерацию"
      onSubmit={handleSubmit}
    />
  );
};
